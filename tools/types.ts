import type { OpenAI } from "openai";

export type Tool = {
	name: string;
	description: string;
	parameters: Record<string, unknown>; // JSON schema
	needsPermission: boolean; // read-only tools: false, shell/file-write: true
	run: (args: any, signal?: AbortSignal) => Promise<unknown>;
};

export const toOpenAI = (t: Tool): OpenAI.ChatCompletionFunctionTool => ({
	type: "function",
	function: {
		name: t.name,
		description: t.description,
		parameters: t.parameters,
	},
});
