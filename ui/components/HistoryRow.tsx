// How each kind of finished row looks.

import { Box, Text } from "ink";
import { formatArgs, shortenOutput } from "../format";
import type { HistoryItem, ToolItem } from "../types";
import { theme } from "../theme";
import { Markdown } from "./Markdown";

type HistoryRowProps = {
	item: HistoryItem;
};

export function HistoryRow({ item }: HistoryRowProps) {
	switch (item.kind) {
		case "user":
			return <UserMessage text={item.text} />;
		case "assistant":
			return <AssistantMessage text={item.text} />;
		case "tool":
			return <ToolRow item={item} />;
		case "error":
			return <ErrorRow message={item.message} />;
		case "info":
			return <InfoRow text={item.text} />;
	}
}

function UserMessage({ text }: { text: string }) {
	return (
		<Box marginTop={1}>
			<Text color={theme.leaf}>{"> "}</Text>
			<Text color={theme.dim}>{text}</Text>
		</Box>
	);
}

/** Also used for the message that is still streaming. */
export function AssistantMessage({ text }: { text: string }) {
	return (
		<Box marginTop={1}>
			<Box width={2}>
				<Text>●</Text>
			</Box>
			<Box flexGrow={1}>
				{/* trim: models often start or end with blank lines */}
				<Markdown text={text.trim()} />
			</Box>
		</Box>
	);
}

function ToolRow({ item }: { item: ToolItem }) {
	const bulletColor = item.ok ? theme.leaf : theme.danger;

	// Denied or unknown tools never started, so they have no args.
	let label = item.name;
	if (item.args !== undefined) {
		label = `${item.name}(${formatArgs(item.args)})`;
	}

	return (
		<Box flexDirection="column" marginTop={1}>
			<Box>
				<Box width={2}>
					<Text color={bulletColor}>●</Text>
				</Box>
				<Text bold>{label}</Text>
			</Box>
			<Box paddingLeft={2}>
				<Box width={3}>
					<Text dimColor>⎿</Text>
				</Box>
				<Box flexGrow={1}>
					<Text dimColor={item.ok} color={item.ok ? undefined : theme.danger}>
						{shortenOutput(item.output)}
					</Text>
				</Box>
			</Box>
		</Box>
	);
}

function ErrorRow({ message }: { message: string }) {
	return (
		<Box marginTop={1}>
			<Text color={theme.danger}>Error: {message}</Text>
		</Box>
	);
}

function InfoRow({ text }: { text: string }) {
	return (
		<Box marginTop={1}>
			<Text dimColor>{text}</Text>
		</Box>
	);
}
