import { weatherTool } from "./weather";
import { toOpenAI, type Tool } from "./types";

const tools: Tool[] = [weatherTool];

export const registry: Record<string, Tool> = Object.fromEntries(
	tools.map((t) => [t.name, t]),
);

// Pass this to chat.completions.create({ tools })
export const toolDefinitions = tools.map(toOpenAI);
