import type { OpenAI } from "openai";
import { getClient } from "../provider";
import { context } from "../provider/context";
import  { getModel } from "../provider/model_selector";
import { registry, toolDefinitions } from "../tools";
import type { AgentEvent, RunOptions } from "./events";

/** Upper bound on model calls per user turn, so a tool-happy model can't loop forever. */
const MAX_STEPS = 25;

/** Tools the user answered "always" for. Lives for the whole session. */
const sessionAllowed = new Set<string>();

/** A tool call collected from stream chunks. */
type ToolCall = { id: string; name: string; args: string };


/**
 * Runs one user turn: streams model replies, runs requested tools, and repeats
 * until the model answers without tool calls. Never prints, only yields events.
 */
export async function* runAgent(
	userText: string,
	opts: RunOptions,
): AsyncGenerator<AgentEvent> {
	const { signal } = opts;

	// Tool calls the model asked for that don't have a role:"tool" reply yet.
	// The API rejects the next request if any are left unanswered.
	let unanswered: ToolCall[] = [];

	context.addToContext({ role: "user", content: userText });

	try {
		for (let step = 0; step < MAX_STEPS; step++) {
			const { text, toolCalls } = yield* streamReply(signal);

			// On abort, the SDK ends the stream quietly instead of throwing.
			// Keep the text written so far (but not half-received tool calls) and stop.
			if (signal.aborted) {
				if (text !== "") {
					context.addToContext({ role: "assistant", content: text });
					yield { type: "assistant_done", text };
				}
				yield { type: "turn_done", reason: "aborted" };
				return;
			}

			context.addToContext(assistantMessage(text, toolCalls));
			yield { type: "assistant_done", text };

			if (toolCalls.length === 0) {
				yield { type: "turn_done", reason: "complete" };
				return;
			}

			unanswered = [...toolCalls];
			for (const call of toolCalls) {
				if (signal.aborted) break;
				const output = yield* runToolCall(call, opts);
				context.addToContext({ role: "tool", tool_call_id: call.id, content: output });
				unanswered = unanswered.filter((c) => c !== call);
			}

			if (signal.aborted) {
				answerInterrupted(unanswered);
				yield { type: "turn_done", reason: "aborted" };
				return;
			}
		}

		yield { type: "error", message: `Stopped after ${MAX_STEPS} steps without a final answer` };
		yield { type: "turn_done", reason: "error" };
	} catch (err) {
		answerInterrupted(unanswered);
		if (signal.aborted) {
			yield { type: "turn_done", reason: "aborted" };
			return;
		}
		yield { type: "error", message: err instanceof Error ? err.message : String(err) };
		yield { type: "turn_done", reason: "error" };
	}
}

/** One streamed model call. Yields text_delta events, returns the full reply. */
async function* streamReply(
	signal: AbortSignal,
): AsyncGenerator<AgentEvent, { text: string; toolCalls: ToolCall[] }> {


	const client = await getClient();
	const model_string = await getModel();
	const stream = await client.chat.completions.create(
		{
			model: model_string,
			messages: context.getContext(),
			temperature: 0.5,
			tools: toolDefinitions,
			tool_choice: "auto",
			stream: true,
		},
		{ signal, maxRetries: 2 },
	);

	let text = "";
	// Tool calls arrive in pieces: the id and name first, then the JSON
	// arguments split across chunks. `index` says which call a piece belongs to.
	const calls: ToolCall[] = [];

	for await (const chunk of stream) {
		const delta = chunk.choices[0]?.delta;
		if (!delta) continue;

		if (delta.content) {
			text += delta.content;
			yield { type: "text_delta", text: delta.content };
		}

		for (const piece of delta.tool_calls ?? []) {
			const call = (calls[piece.index] ??= { id: "", name: "", args: "" });
			if (piece.id) call.id = piece.id;
			if (piece.function?.name) call.name += piece.function.name;
			if (piece.function?.arguments) call.args += piece.function.arguments;
		}
	}

	return { text, toolCalls: calls.filter(Boolean) };
}

/** Looks up, gates, and runs one tool call. Returns the content sent back to the model. */
async function* runToolCall(
	call: ToolCall,
	{ signal, requestApproval }: RunOptions,
): AsyncGenerator<AgentEvent, string> {
	const fail = (message: string): AgentEvent & { type: "tool_result" } => ({
		type: "tool_result",
		id: call.id,
		name: call.name,
		ok: false,
		output: JSON.stringify({ error: message }),
	});

	const tool = registry[call.name];
	if (!tool) {
		const ev = fail(`Unknown tool: ${call.name}`);
		yield ev;
		return ev.output;
	}

	let args: unknown;
	try {
		args = JSON.parse(call.args || "{}");
	} catch {
		const ev = fail(`Invalid JSON arguments: ${call.args}`);
		yield ev;
		return ev.output;
	}

	if (tool.needsPermission && !sessionAllowed.has(tool.name)) {
		const decision = await requestApproval({ id: call.id, name: call.name, args });
		if (decision === "always") sessionAllowed.add(tool.name);
		if (decision === "deny") {
			const ev = fail("User denied this tool call");
			yield ev;
			return ev.output;
		}
	}

	yield { type: "tool_start", id: call.id, name: call.name, args };

	try {
		const result = await tool.run(args, signal);
		const output = JSON.stringify(result ?? null);
		yield { type: "tool_result", id: call.id, name: call.name, ok: true, output };
		return output;
	} catch (err) {
		const ev = fail(err instanceof Error ? err.message : String(err));
		yield ev;
		return ev.output;
	}
}

function assistantMessage(
	text: string,
	toolCalls: ToolCall[],
): OpenAI.ChatCompletionAssistantMessageParam {
	if (toolCalls.length === 0) return { role: "assistant", content: text };
	return {
		role: "assistant",
		content: text || null,
		tool_calls: toolCalls.map((c) => ({
			id: c.id,
			type: "function",
			function: { name: c.name, arguments: c.args },
		})),
	};
}

/** Keeps the history valid after an abort: every tool call needs a reply. */
function answerInterrupted(calls: ToolCall[]) {
	for (const call of calls) {
		context.addToContext({
			role: "tool",
			tool_call_id: call.id,
			content: JSON.stringify({ error: "Interrupted by user" }),
		});
	}
}
