// The bordered input box at the bottom.

import { Box, Text } from "ink";
import TextInput from "ink-text-input";
import { theme } from "../theme";

type PromptInputProps = {
	value: string;
	onChange: (value: string) => void;
	onSubmit: (value: string) => void;
	/** When false, typing is ignored (while the agent is working). */
	isActive: boolean;
};

export function PromptInput({ value, onChange, onSubmit, isActive }: PromptInputProps) {
	const borderColor = isActive ? theme.leaf : theme.leafDark;

	return (
		// flexShrink={0}: keep the full box even when the screen is full
		<Box flexShrink={0} borderStyle="round" borderColor={borderColor} paddingX={1}>
			<Text color={isActive ? theme.leaf : theme.dim}>{"> "}</Text>
			<TextInput
				value={value}
				onChange={onChange}
				onSubmit={onSubmit}
				focus={isActive}
				placeholder={isActive ? "Ask anything…" : ""}
			/>
		</Box>
	);
}
