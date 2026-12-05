import { readFile } from "node:fs/promises";
import { getConfigPath } from "./path";
import { validateConfig, type Config } from "./schema";

/**
 * Reads and validates the config file.
 *
 * Returns:
 * - Config object if file exists and is valid
 * - null if file doesn't exist
 * - throws if file exists but is invalid (corrupt JSON or failed validation)
 */
export async function readConfig(): Promise<Config | null> {
  const configPath = getConfigPath();

  let raw: string;
  try {
    raw = await readFile(configPath, "utf-8");
  } catch (err) {
    // File doesn't exist (ENOENT) -> no config yet
    if (err instanceof Error && "code" in err && err.code === "ENOENT") {
      return null;
    }
    // Any other error (permission, etc.) -> rethrow
    throw err;
  }

  // Parse JSON
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new Error(`Config file is not valid JSON: ${configPath}`);
  }

  // Validate against schema
  const result = validateConfig(parsed);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Config validation failed: ${issues}`);
  }

  return result.data;
}

/**
 * Reads config but never throws.
 * Returns null if missing, invalid, or unreadable.
 * Useful for places that want to handle "no config" gracefully.
 */
export async function tryReadConfig(): Promise<Config | null> {
  try {
    return await readConfig();
  } catch {
    return null;
  }
}