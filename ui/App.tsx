// The whole screen.
//
//   <Static>            finished rows, printed once, then part of terminal scrollback
//   streaming text      the assistant message being written right now
//   running tool        ● name(args) with a spinner
//   thinking line       spinner + "esc to interrupt"
//   permission prompt   only while a tool waits for y/n/a
//   input box

import { useState } from "react";
import { Box, Static, useApp, useInput } from "ink";
import { useAgent } from "./useAgent";
import { AssistantMessage, HistoryRow } from "./components/HistoryRow";
import { LiveTool } from "./components/LiveTool";
import { PermissionPrompt } from "./components/PermissionPrompt";
import { PromptInput } from "./components/PromptInput";
import { Thinking } from "./components/Thinking";

export function App() {
	const agent = useAgent();
	const { exit } = useApp();
	const [inputValue, setInputValue] = useState("");

	const isIdle = agent.status === "idle";

	// Global keys. ink-text-input handles normal typing in the input box.
	useInput((input, key) => {
		if (key.escape) {
			if (!isIdle) {
				agent.interrupt();
			}
			return;
		}

		if (key.ctrl && input === "c") {
			if (isIdle) {
				exit();
			} else {
				agent.interrupt();
			}
		}
	});

	function handleSubmit(value: string) {
		const text = value.trim();
		setInputValue("");

		if (text === "/exit") {
			exit();
			return;
		}

		agent.send(text);
	}

	return (
		<Box flexDirection="column">
			<Static items={agent.history}>
				{(item) => <HistoryRow key={item.id} item={item} />}
			</Static>

			{agent.streamingText !== "" && <AssistantMessage text={agent.streamingText} />}

			{agent.runningTool !== null && <LiveTool tool={agent.runningTool} />}

			{agent.status === "running" && agent.runningTool === null && <Thinking />}

			{agent.pendingApproval !== null && (
				<PermissionPrompt
					request={agent.pendingApproval.request}
					onAnswer={agent.answerApproval}
				/>
			)}

			<PromptInput
				value={inputValue}
				onChange={setInputValue}
				onSubmit={handleSubmit}
				isActive={isIdle}
			/>
		</Box>
	);
}
