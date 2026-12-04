// The contract between the agent core and whatever renders it (Ink UI, tests, logs).
// The core only *yields* these; it never prints or touches the UI.

/** Core → UI: everything that happens during one user turn. */
export type AgentEvent =
	/** A chunk of streamed assistant text. Append to the live message. */
	| { type: "text_delta"; text: string }
	/** The assistant finished a message. `text` is the full content (may be ""). */
	| { type: "assistant_done"; text: string }
	/** A tool is about to run (after any permission check passed). */
	| { type: "tool_start"; id: string; name: string; args: unknown }
	/** A tool finished. `output` is what was sent back to the model. */
	| { type: "tool_result"; id: string; name: string; ok: boolean; output: string }
	/** Something went wrong. The turn ends after this. */
	| { type: "error"; message: string }
	/** The turn is over: the model replied without tool calls, or it was aborted. */
	| { type: "turn_done"; reason: "complete" | "aborted" | "error" };

export type AgentEventType = AgentEvent["type"];

/** A tool call waiting for the user's decision. */
export type ApprovalRequest = {
	id: string;
	name: string;
	args: unknown;
};

/** "always" = allow this tool for the rest of the session. */
export type ApprovalDecision = "allow" | "deny" | "always";

/** UI → core: the hooks the agent calls back into while running a turn. */
export type RunOptions = {
	/** Aborting this ends the turn (model stream and running tool). */
	signal: AbortSignal;
	/** Called for tools with `needsPermission: true`. The UI resolves the promise. */
	requestApproval: (req: ApprovalRequest) => Promise<ApprovalDecision>;
};
