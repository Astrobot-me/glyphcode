// Small text helpers used by the components.

/**
 * Turns tool args into a short label.
 * { city: "Bengaluru" }  ->  city: "Bengaluru"
 */
export function formatArgs(args: unknown): string {
	if (args === null || typeof args !== "object") {
		return JSON.stringify(args);
	}

	const parts: string[] = [];
	for (const [key, value] of Object.entries(args)) {
		parts.push(`${key}: ${JSON.stringify(value)}`);
	}
	return truncate(parts.join(", "), 80);
}

/** Keeps at most `maxLines` lines, and at most `maxChars` characters. */
export function shortenOutput(text: string, maxLines = 3, maxChars = 300): string {
	let lines = text.split("\n");
	let result = text;

	if (lines.length > maxLines) {
		const hidden = lines.length - maxLines;
		lines = lines.slice(0, maxLines);
		result = `${lines.join("\n")}\n… +${hidden} lines`;
	}

	return truncate(result, maxChars);
}

function truncate(text: string, maxChars: number): string {
	if (text.length <= maxChars) {
		return text;
	}
	return `${text.slice(0, maxChars)}…`;
}
