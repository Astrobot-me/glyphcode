// The "working" line shown while a turn is running.

import { Box, Text } from "ink";
import Spinner from "ink-spinner";
import { theme } from "../theme";

export function Thinking() {
	return (
		<Box marginTop={1}>
			<Text color={theme.leaf}>
				<Spinner type="dots" />
			</Text>
			<Text color={theme.leaf}> Thinking… </Text>
			<Text dimColor>(esc to interrupt)</Text>
		</Box>
	);
}
