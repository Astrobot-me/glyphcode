

import { useState, useEffect, useRef } from "react";
import { Box, useApp, useInput, useWindowSize } from "ink";
import { useAgent } from "./useAgent";
import { theme } from "./theme";
import { Header } from "./components/Header";
import { AssistantMessage, HistoryRow } from "./components/HistoryRow";
import { LiveTool } from "./components/LiveTool";
import { PermissionPrompt } from "./components/PermissionPrompt";
import { PromptInput } from "./components/PromptInput";
import { Thinking } from "./components/Thinking";
import { Scrollbar } from "./components/Scrollbar";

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

	// Scroll state
	const [scrollOffset, setScrollOffset] = useState(0); // 0 = at bottom
	const [atBottom, setAtBottom] = useState(true);
	const transcriptHeightRef = useRef(0);

	const isIdle = agent.status === "idle";

	// Calculate visible history based on scroll offset
	const transcriptHeight = rows - 4; // Account for header, border, input box
	transcriptHeightRef.current = transcriptHeight;
	const visibleCount = Math.min(MAX_VISIBLE_ROWS, transcriptHeight);
	const maxOffset = Math.max(0, agent.history.length - visibleCount);
	const clampedOffset = Math.min(scrollOffset, maxOffset);

	// Auto-scroll to bottom when new messages arrive and we're at bottom
	useEffect(() => {
		if (atBottom && agent.history.length > 0) {
			setScrollOffset(0);
			setAtBottom(true);
		}
	}, [agent.history.length, atBottom]);

	const visibleHistory = agent.history.slice(
		-clampedOffset - visibleCount,
		-clampedOffset || undefined
	);

	// When at bottom, show live content (streaming, tools, thinking)
	// When scrolled up, hide live content and show only history window
	const showLiveContent = atBottom && clampedOffset === 0;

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

		// Scroll keys (only when not in input mode)
		if (isIdle) {
			const maxOffset = Math.max(0, agent.history.length - visibleCount);
			if (key.upArrow) {
				setScrollOffset((prev) => Math.min(prev + 1, maxOffset));
				setAtBottom(false);
			} else if (key.downArrow) {
				setScrollOffset((prev) => {
					const next = Math.max(prev - 1, 0);
					if (next === 0) setAtBottom(true);
					return next;
				});
			} else if (key.pageUp) {
				setScrollOffset((prev) => Math.min(prev + visibleCount, maxOffset));
				setAtBottom(false);
			} else if (key.pageDown) {
				setScrollOffset((prev) => {
					const next = Math.max(prev - visibleCount, 0);
					if (next === 0) setAtBottom(true);
					return next;
				});
			} else if (key.home) {
				setScrollOffset(maxOffset);
				setAtBottom(false);
			} else if (key.end) {
				setScrollOffset(0);
				setAtBottom(true);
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
				  At bottom: justifyContent="flex-end" keeps newest messages at bottom.
				  Scrolled up: justifyContent="flex-start" shows history window from top.
				  Each row has flexShrink={0}, so rows keep their real height.
				*/}
				<Box
					flexDirection="column"
					flexGrow={1}
					justifyContent={atBottom && clampedOffset === 0 ? "flex-end" : "flex-start"}
					paddingX={1}
					position="relative"
				>
					{visibleHistory.map((item) => (
						<Box key={item.id} flexShrink={0}>
							<HistoryRow item={item} />
						</Box>
					))}

					{showLiveContent && agent.streamingText !== "" && (
						<Box flexShrink={0}>
							<AssistantMessage text={agent.streamingText} />
						</Box>
					)}

					{showLiveContent && agent.runningTool !== null && (
						<Box flexShrink={0}>
							<LiveTool tool={agent.runningTool} />
						</Box>
					)}

					{showLiveContent && agent.status === "running" && agent.runningTool === null && (
						<Box flexShrink={0}>
							<Thinking />
						</Box>
					)}

					<Scrollbar
						totalItems={agent.history.length}
						visibleItems={visibleCount}
						scrollOffset={clampedOffset}
						height={transcriptHeight}
					/>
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
