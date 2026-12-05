// Top of the screen: the clover logo, and next to it the app name,
// the model in use and the current folder.

import { Box, Text } from "ink";
import packageJson from "../../package.json";
import { getModelSync } from "../../provider/model_selector";
import { theme } from "../theme";
import { Logo } from "./Logo";

export function Header() {
	return (
		<Box
			flexShrink={0} // never squeeze the header when the chat gets long
			paddingX={1}
			paddingBottom={1}
			borderStyle="single"
			borderColor={theme.leafDark}
			borderTop={false}
			borderLeft={false}
			borderRight={false}
		>
			<Logo />

			{/* justifyContent="center" puts the 3 lines in the middle of the logo's height */}
			<Box flexDirection="column" justifyContent="center" marginLeft={3}>
				<Text>
					<Text bold color={theme.leaf}>
						glyph
					</Text>
					<Text color={theme.dim}> v{packageJson.version}</Text>
				</Text>
				<Text color={theme.dim}>{getModelSync()}</Text>
				<Text color={theme.dim}>{process.cwd()}</Text>
			</Box>
		</Box>
	);
}
