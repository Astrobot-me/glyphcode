// The bordered input box at the bottom.

import { Box, Text } from "ink";
import TextInput from "ink-text-input";

type PromptInputProps = {
	value: string;
	onChange: (value: string) => void;
	onSubmit: (value: string) => void;
	/** When false, typing is ignored (while the agent is working). */
	isActive: boolean;
};

export function PromptInput({ value, onChange, onSubmit, isActive }: PromptInputProps) {
	const borderColor = isActive ? "gray" : "blackBright";

	return (
		<Box borderStyle="round" borderColor={borderColor} paddingX={1} marginTop={1}>
			<Text color={isActive ? "white" : "gray"}>{"> "}</Text>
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
