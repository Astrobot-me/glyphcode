// Temporary plain-terminal front end for the agent core. Ink replaces this in Phase 2.
import * as readline from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { runAgent } from "../core/agent";
import type { AgentEvent, ApprovalDecision } from "../core/events";

const rl = readline.createInterface({ input: stdin, output: stdout });

let current: AbortController | null = null;

// Ctrl+C during a turn interrupts it; Ctrl+C at the prompt exits.
rl.on("SIGINT", () => {
	if (current) {
		current.abort();
	} else {
		rl.close();
		process.exit(0);
	}
});

// stdin ended (Ctrl+D, or piped input ran out): exit instead of crashing on the next question.
// If a turn is running, let it finish first (the main loop checks `closed`).
let closed = false;
rl.on("close", () => {
	closed = true;
	if (!current) process.exit(0);
});

const dim =(s: string) => `\x1b[2m${s}\x1b[0m`;
const red = (s: string) => `\x1b[31m${s}\x1b[0m`;

function print(ev: AgentEvent) {
	switch (ev.type) {
		case "text_delta":
			stdout.write(ev.text);
			break;
		case "assistant_done":
			if (ev.text) stdout.write("\n");
			break;
		case "tool_start":
			stdout.write(`● ${ev.name}(${JSON.stringify(ev.args)})\n`);
			break;
		case "tool_result": {
			const out = ev.output.length > 200 ? `${ev.output.slice(0, 200)}…` : ev.output;
			stdout.write(`  ⎿ ${ev.ok ? dim(out) : red(out)}\n`);
			break;
		}
		case "error":
			stdout.write(red(`Error: ${ev.message}\n`));
			break;
		case "turn_done":
			if (ev.reason === "aborted") stdout.write(dim("(interrupted)\n"));
			break;
	}
}

async function requestApproval(req: { name: string; args: unknown }): Promise<ApprovalDecision> {
	const answer = await rl.question(`Allow ${req.name}(${JSON.stringify(req.args)})? [y/n/a] `);
	const a = answer.trim().toLowerCase();
	return a === "a" ? "always" : a === "y" ? "allow" : "deny";
}

console.log(dim("sumocode: type a message, /exit to quit, Ctrl+C to interrupt"));

while (true) {
	const text = (await rl.question("\n> ")).trim();
	if (!text) continue;
	if (text === "/exit") break;

	current = new AbortController();
	for await (const ev of runAgent(text, { signal: current.signal, requestApproval })) {
		print(ev);
	}
	current = null;
	if (closed) break;
}

rl.close();
