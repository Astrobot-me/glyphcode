// The whole screen. It always fills the terminal window:
//
//   ╭─ main box (grows to fill the height) ─────╮
//   │  Header         clover logo + app info    │
//   │  Transcript     messages, newest at the   │
//   │                 bottom; old ones are cut  │
//   │                 off at the top            │
//   │  live rows      streaming text, running   │
//   │                 tool, thinking, approval  │
//   ╰───────────────────────────────────────────╯
//   ╭─ input box ───────────────────────────────╮
//   ╰───────────────────────────────────────────╯

import { useState } from "react";
import { Box, useApp, useInput, useWindowSize } from "ink";
import { useAgent } from "./useAgent";
import { theme } from "./theme";
import { Header } from "./components/Header";
import { AssistantMessage, HistoryRow } from "./components/HistoryRow";
import { LiveTool } from "./components/LiveTool";
import { PermissionPrompt } from "./components/PermissionPrompt";
import { PromptInput } from "./components/PromptInput";
import { Thinking } from "./components/Thinking";

/**
 * Only the newest rows are drawn. Older ones would be cut off by the box anyway,
 * and drawing fewer rows keeps every redraw fast.
 */
const MAX_VISIBLE_ROWS = 50;

export function App() {
	const agent = useAgent();
	const { exit } = useApp();
	const { rows } = useWindowSize(); // re-renders when the terminal is resized
	const [inputValue, setInputValue] = useState("");

	const isIdle = agent.status === "idle";
	const visibleHistory = agent.history.slice(-MAX_VISIBLE_ROWS);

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
		<Box flexDirection="column" height={rows}>
			{/* Main box: flexGrow={1} makes it take all the height the input box doesn't use */}
			<Box
				flexDirection="column"
				flexGrow={1}
				borderStyle="round"
				borderColor={theme.leaf}
			>
				<Header />

				{/*
				  Transcript area.
				  justifyContent="flex-end" keeps the newest messages at the bottom.
				  overflow="hidden" cuts off whatever doesn't fit at the top.
				  Each row has flexShrink={0}, so rows keep their real height and get
				  cut off, instead of being squeezed to fit.
				*/}
				<Box
					flexDirection="column"
					flexGrow={1}
					justifyContent="flex-end"
					overflow="hidden"
					paddingX={1}
				>
					{visibleHistory.map((item) => (
						<Box key={item.id} flexShrink={0}>
							<HistoryRow item={item} />
						</Box>
					))}

					{agent.streamingText !== "" && (
						<Box flexShrink={0}>
							<AssistantMessage text={agent.streamingText} />
						</Box>
					)}

					{agent.runningTool !== null && (
						<Box flexShrink={0}>
							<LiveTool tool={agent.runningTool} />
						</Box>
					)}

					{agent.status === "running" && agent.runningTool === null && (
						<Box flexShrink={0}>
							<Thinking />
						</Box>
					)}
				</Box>

				{agent.pendingApproval !== null && (
					<Box flexShrink={0} paddingX={1}>
						<PermissionPrompt
							request={agent.pendingApproval.request}
							onAnswer={agent.answerApproval}
						/>
					</Box>
				)}
			</Box>

			<PromptInput
				value={inputValue}
				onChange={setInputValue}
				onSubmit={handleSubmit}
				isActive={isIdle}
			/>
		</Box>
	);
}
