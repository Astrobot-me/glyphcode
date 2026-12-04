// Renders markdown text in the terminal using marked + marked-terminal.

import { Text } from "ink";
import { marked } from "marked";
import { markedTerminal } from "marked-terminal";

// Configure marked to use the terminal renderer
marked.use(markedTerminal());

type MarkdownProps = {
	text: string;
};

export function Markdown({ text }: MarkdownProps) {
	// Parse markdown and render as terminal-formatted text
	const rendered = marked.parse(text.trim());
	return <Text>{rendered}</Text>;
}