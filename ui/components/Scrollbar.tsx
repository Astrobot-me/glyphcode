// Simple scrollbar indicator for the transcript area.

import { Box, Text } from "ink";
import { theme } from "../theme";

type ScrollbarProps = {
	/** Total number of messages in history */
	totalItems: number;
	/** Number of items currently visible */
	visibleItems: number;
	/** Current scroll offset from bottom (0 = at bottom) */
	scrollOffset: number;
	/** Height of the scrollbar area in rows */
	height: number;
};

export function Scrollbar({
	totalItems,
	visibleItems,
	scrollOffset,
	height,
}: ScrollbarProps) {
	if (totalItems <= visibleItems) {
		return null; // No scrollbar needed
	}

	// Calculate thumb position and size
	const maxOffset = totalItems - visibleItems;
	const thumbHeight = Math.max(1, Math.round((visibleItems / totalItems) * height));
	const maxThumbTop = height - thumbHeight;
	// Invert: scrollOffset=0 (at bottom) -> thumb at bottom of track
	const thumbTop = Math.round(((maxOffset - scrollOffset) / maxOffset) * maxThumbTop);

	const lines: string[] = [];
	for (let i = 0; i < height; i++) {
		if (i >= thumbTop && i < thumbTop + thumbHeight) {
			lines.push("█");
		} else {
			lines.push("░");
		}
	}

	return (
		<Box position="absolute" right={0} top={0} height={height} width={1}>
			<Text color={theme.dim}>{lines.join("\n")}</Text>
		</Box>
	);
}