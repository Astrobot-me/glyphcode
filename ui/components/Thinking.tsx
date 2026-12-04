// The "working" line shown while a turn is running.

import { Box, Text } from "ink";
import Spinner from "ink-spinner";

export function Thinking() {
	return (
		<Box marginTop={1}>
			<Text color="magenta">
				<Spinner type="dots" />
			</Text>
			<Text color="magenta"> Thinking… </Text>
			<Text dimColor>(esc to interrupt)</Text>
		</Box>
	);
}
