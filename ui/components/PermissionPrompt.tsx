// Asks the user whether a tool may run. Esc is handled by App (it interrupts the turn).

import { Box, Text, useInput } from "ink";
import type { ApprovalDecision, ApprovalRequest } from "../../core/events";
import { formatArgs } from "../format";
import { theme } from "../theme";

type PermissionPromptProps = {
	request: ApprovalRequest;
	onAnswer: (decision: ApprovalDecision) => void;
};

export function PermissionPrompt({ request, onAnswer }: PermissionPromptProps) {
	useInput((input) => {
		const key = input.toLowerCase();
		if (key === "y") {
			onAnswer("allow");
		} else if (key === "a") {
			onAnswer("always");
		} else if (key === "n") {
			onAnswer("deny");
		}
	});

	return (
		<Box flexDirection="column" borderStyle="round" borderColor={theme.warning} paddingX={1} marginTop={1}>
			<Text bold color={theme.warning}>
				Allow this tool to run?
			</Text>
			<Text>
				{request.name}({formatArgs(request.args)})
			</Text>
			<Box marginTop={1}>
				<Text>
					<Text color={theme.leaf}>(y)</Text> yes   <Text color="cyan">(a)</Text> always   <Text color={theme.danger}>(n)</Text> no
				</Text>
			</Box>
		</Box>
	);
}
