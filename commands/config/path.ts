import { homedir } from "node:os";
import { join } from "node:path";

/**
 * Returns the absolute path to the Glyph config directory.
 *
 * - Linux/macOS: ~/.glyph
 * - Windows: %APPDATA%\.glyph  (e.g. C:\Users\Name\AppData\Roaming\.glyph)
 *
 * We use the OS-specific convention so the config lives in the standard
 * location for each platform.
 */
export function getConfigDir(): string {
  const home = homedir();

  // On Windows, APPDATA is the roaming app data folder (e.g. C:\Users\Name\AppData\Roaming)
  // On Unix, we fall back to ~/.config or ~ if XDG_CONFIG_HOME isn't set
  if (process.platform === "win32") {
    const appData = process.env.APPDATA;
    if (appData) {
      return join(appData, ".glyph");
    }
    // Fallback if APPDATA isn't set (shouldn't happen on normal Windows)
    return join(home, ".glyph");
  }

  // Linux/macOS: respect XDG_CONFIG_HOME if set, otherwise ~/.config
  const xdgConfig = process.env.XDG_CONFIG_HOME;
  if (xdgConfig) {
    return join(xdgConfig, "glyph");
  }

  return join(home, ".config", "glyph");
}

/**
 * Returns the absolute path to the config.json file.
 */
export function getConfigPath(): string {
  return join(getConfigDir(), "config.json");
}