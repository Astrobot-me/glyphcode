// glyph's mascot: a pixel-art three-leaf clover.
//
// Each character in PIXELS is one pixel:
//   "o" = dark green (outline and stem)
//   "#" = green (leaf)
//   "w" = white (shine)
//   "." = empty
//
// To redraw the logo, just edit the letters below.
//
// How it is drawn:
// A terminal cell is about twice as tall as it is wide. So every cell shows
// TWO pixels stacked on top of each other, using the half-block character "▀":
//   - the text color paints the top half (the upper pixel)
//   - the background color paints the bottom half (the lower pixel)
// That way the pixels come out square, and 12 pixel rows fit in 6 lines.

import { Box, Text } from "ink";
import { theme } from "../theme";

const PIXELS = [
	".....ooooooo....",
	".....ow#o##o....",
	".....o#####o....",
	".....oo###oo....",
	"oooo..oo#oo.oooo",
	"ow#oo..ooo.ow##o",
	"o###oo..o.oo###o",
	"oo###o.oooo###oo",
	"o###oo..o.oo###o",
	"o##oo....o.oo##o",
	"oooo.....o..oooo",
	"..........o.....",
];

/** Returns the color for one pixel, or undefined for an empty pixel. */
function pixelColor(pixel: string): string | undefined {
	if (pixel === "o") return theme.leafDark;
	if (pixel === "#") return theme.leaf;
	if (pixel === "w") return "white";
	return undefined;
}

/** Draws one terminal cell from two pixels: `top` and `bottom`. */
function Cell({ top, bottom }: { top: string; bottom: string }) {
	const topColor = pixelColor(top);
	const bottomColor = pixelColor(bottom);

	// Both empty: a plain space.
	if (topColor === undefined && bottomColor === undefined) {
		return <Text> </Text>;
	}

	// Only the bottom pixel: lower half-block in the bottom color.
	if (topColor === undefined) {
		return <Text color={bottomColor}>▄</Text>;
	}

	// Only the top pixel: upper half-block in the top color.
	if (bottomColor === undefined) {
		return <Text color={topColor}>▀</Text>;
	}

	// Both pixels: upper half in the text color, lower half in the background color.
	return (
		<Text color={topColor} backgroundColor={bottomColor}>
			▀
		</Text>
	);
}

export function Logo() {
	// Walk the pixel rows two at a time: each pair becomes one line of text.
	const lines = [];
	for (let row = 0; row < PIXELS.length; row = row + 2) {
		const topRow = PIXELS[row] ?? "";
		const bottomRow = PIXELS[row + 1] ?? ""; // missing last row = empty

		const cells = [];
		for (let column = 0; column < topRow.length; column = column + 1) {
			const top = topRow[column] ?? ".";
			const bottom = bottomRow[column] ?? ".";
			cells.push(<Cell key={column} top={top} bottom={bottom} />);
		}

		lines.push(<Text key={row}>{cells}</Text>);
	}

	return <Box flexDirection="column">{lines}</Box>;
}
