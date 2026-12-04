// The row for a tool that is still running: a spinner instead of a bullet.

import { Box, Text } from "ink";
import Spinner from "ink-spinner";
import { formatArgs } from "../format";
import type { RunningTool } from "../types";

type LiveToolProps = {
	tool: RunningTool;
};

export function LiveTool({ tool }: LiveToolProps) {
	return (
		<Box marginTop={1}>
			<Box width={2}>
				<Text color="yellow">
					<Spinner type="dots" />
				</Text>
			</Box>
			<Text bold>
				{tool.name}({formatArgs(tool.args)})
			</Text>
		</Box>
	);
}
