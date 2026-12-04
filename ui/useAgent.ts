// The bridge between the agent core and React.
// It runs runAgent(), turns each event into state, and gives the UI
// three actions: send(), interrupt() and answerApproval().

import { useEffect, useRef, useState } from "react";
import { runAgent } from "../core/agent";
import type { AgentEvent, ApprovalDecision, ApprovalRequest } from "../core/events";
import type { HistoryItem, RunningTool } from "./types";

export type AgentStatus = "idle" | "running" | "approval";

/** A tool call waiting for y/n/a, plus the function that answers the agent. */
export type PendingApproval = {
	request: ApprovalRequest;
	resolve: (decision: ApprovalDecision) => void;
};

/** How often streamed text is copied to the screen, in milliseconds. */
const STREAM_FLUSH_MS = 40;

const WELCOME: HistoryItem = {
	kind: "info",
	id: "welcome",
	text: "sumocode · esc to interrupt · /exit to quit",
};

export function useAgent() {
	// ----- State the UI renders -----
	const [history, setHistory] = useState<HistoryItem[]>([WELCOME]);
	const [streamingText, setStreamingText] = useState("");
	const [runningTool, setRunningTool] = useState<RunningTool | null>(null);
	const [status, setStatus] = useState<AgentStatus>("idle");
	const [pendingApproval, setPendingApproval] = useState<PendingApproval | null>(null);

	// ----- Values that change without needing a re-render -----
	// The controller for the turn in progress. Calling abort() stops it.
	const abortControllerRef = useRef<AbortController | null>(null);
	// The full text of the assistant message being streamed.
	const textBufferRef = useRef("");
	// The tool that is running right now. Same as the `runningTool` state, but
	// readable immediately: a fast tool can finish before React re-renders.
	const runningToolRef = useRef<RunningTool | null>(null);
	// Counter used to give every history row a unique id.
	const nextIdRef = useRef(1);

	function makeId(): string {
		const id = String(nextIdRef.current);
		nextIdRef.current = nextIdRef.current + 1;
		return id;
	}

	function addToHistory(item: HistoryItem) {
		setHistory((previous) => [...previous, item]);
	}

	// Text deltas can arrive many times per millisecond. Re-rendering on every one
	// makes the terminal flicker, so we collect them in textBufferRef and copy the
	// buffer to the screen on a timer while a turn is running.
	useEffect(() => {
		if (status === "idle") {
			return;
		}
		const timer = setInterval(() => {
			setStreamingText(textBufferRef.current);
		}, STREAM_FLUSH_MS);

		return () => {
			clearInterval(timer);
		};
	}, [status]);

	/** Updates state for one event from the agent. */
	function handleEvent(event: AgentEvent) {
		switch (event.type) {
			case "text_delta": {
				textBufferRef.current = textBufferRef.current + event.text;
				break;
			}

			case "assistant_done": {
				if (event.text.trim() !== "") {
					addToHistory({ kind: "assistant", id: makeId(), text: event.text });
				}
				textBufferRef.current = "";
				setStreamingText("");
				break;
			}

			case "tool_start": {
				const tool: RunningTool = { id: event.id, name: event.name, args: event.args };
				runningToolRef.current = tool;
				setRunningTool(tool);
				break;
			}

			case "tool_result": {
				// The args come from tool_start, or from requestApproval for a denied
				// tool. An unknown tool has neither, so it shows no args.
				let args: unknown = undefined;
				if (runningToolRef.current && runningToolRef.current.id === event.id) {
					args = runningToolRef.current.args;
				}
				addToHistory({
					kind: "tool",
					id: makeId(),
					name: event.name,
					args: args,
					ok: event.ok,
					output: event.output,
				});
				runningToolRef.current = null;
				setRunningTool(null);
				break;
			}

			case "error": {
				addToHistory({ kind: "error", id: makeId(), message: event.message });
				break;
			}

			case "turn_done": {
				if (event.reason === "aborted") {
					addToHistory({ kind: "info", id: makeId(), text: "Interrupted" });
				}
				break;
			}
		}
	}

	/** Called by the agent for tools that need permission. Waits for answerApproval(). */
	function requestApproval(request: ApprovalRequest): Promise<ApprovalDecision> {
		// Remember the call, so a "denied" row can still show its args.
		// (No setRunningTool here: we don't want a spinner while waiting.)
		runningToolRef.current = { id: request.id, name: request.name, args: request.args };

		return new Promise<ApprovalDecision>((resolve) => {
			setPendingApproval({ request: request, resolve: resolve });
			setStatus("approval");
		});
	}

	/** Called by the PermissionPrompt when the user presses y, n or a. */
	function answerApproval(decision: ApprovalDecision) {
		if (pendingApproval === null) {
			return;
		}
		pendingApproval.resolve(decision);
		setPendingApproval(null);
		setStatus("running");
	}

	/** Sends a user message and runs the agent until the turn is done. */
	async function send(text: string) {
		const message = text.trim();
		if (message === "" || status !== "idle") {
			return;
		}

		addToHistory({ kind: "user", id: makeId(), text: message });
		setStatus("running");

		const controller = new AbortController();
		abortControllerRef.current = controller;

		try {
			const events = runAgent(message, {
				signal: controller.signal,
				requestApproval: requestApproval,
			});
			for await (const event of events) {
				handleEvent(event);
			}
		} catch (err) {
			// runAgent reports its own errors as events, so this is only a safety net.
			const errorMessage = err instanceof Error ? err.message : String(err);
			addToHistory({ kind: "error", id: makeId(), message: errorMessage });
		} finally {
			abortControllerRef.current = null;
			textBufferRef.current = "";
			setStreamingText("");
			runningToolRef.current = null;
			setRunningTool(null);
			setPendingApproval(null);
			setStatus("idle");
		}
	}

	/** Stops the turn in progress (Esc or Ctrl+C). */
	function interrupt() {
		// If the agent is waiting for an approval, answer "deny" first,
		// otherwise it would wait forever and never notice the abort.
		if (pendingApproval !== null) {
			pendingApproval.resolve("deny");
			setPendingApproval(null);
		}
		if (abortControllerRef.current !== null) {
			abortControllerRef.current.abort();
		}
	}

	return {
		history,
		streamingText,
		runningTool,
		status,
		pendingApproval,
		send,
		interrupt,
		answerApproval,
	};
}
