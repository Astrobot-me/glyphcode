// One finished row in the transcript. Once a row is in history it never changes,
// because Ink's <Static> prints each item only once.

export type UserItem = {
	kind: "user";
	id: string;
	text: string;
};

export type AssistantItem = {
	kind: "assistant";
	id: string;
	text: string;
};

export type ToolItem = {
	kind: "tool";
	id: string;
	name: string;
	args: unknown;
	ok: boolean;
	output: string;
};

export type ErrorItem = {
	kind: "error";
	id: string;
	message: string;
};

/** Small grey notes, like the welcome line or "Interrupted". */
export type InfoItem = {
	kind: "info";
	id: string;
	text: string;
};

export type HistoryItem = UserItem | AssistantItem | ToolItem | ErrorItem | InfoItem;

/** A tool that has started but not finished yet (shown in the live area). */
export type RunningTool = {
	id: string;
	name: string;
	args: unknown;
};
