import { mkdir, writeFile, rename, chmod, constants, access } from "node:fs/promises";
import { getConfigDir, getConfigPath } from "./path";
import { ConfigSchema, type Config } from "./schema";
import { randomBytes } from "node:crypto";
import { readConfig } from "./read";

/**
 * Ensures the config directory exists with owner-only permissions (700).
 * Creates parent directories as needed.
 */
async function ensureConfigDir(): Promise<void> {
  const dir = getConfigDir();

  try {
    // Check if directory already exists
    await access(dir, constants.F_OK);
    // Directory exists, verify it's a directory (not a file)
    const stats = await import("node:fs/promises").then((fs) => fs.stat(dir));
    if (!stats.isDirectory()) {
      throw new Error(`Config path exists but is not a directory: ${dir}`);
    }
  } catch (err) {
    if (err instanceof Error && "code" in err && err.code === "ENOENT") {
      // Directory doesn't exist, create it with 700 (owner read/write/execute)
      await mkdir(dir, { recursive: true, mode: 0o700 });
    } else {
      throw err;
    }
  }
}

/**
 * Writes config atomically:
 * 1. Creates a temp file in the same directory
 * 2. Writes JSON to temp file
 * 3. Sets file permissions to 600 (owner read/write only)
 * 4. Renames temp file to config.json (atomic on POSIX, near-atomic on Windows)
 *
 * This prevents:
 * - Partial writes if the process crashes mid-write
 * - Corrupt config if disk fills up
 * - Other processes reading half-written file
 *
 * @param config - Validated config object (will be validated again before write)
 * @returns The path that was written
 */
export async function writeConfig(config: Config): Promise<string> {
  // Validate before writing (defensive)
  const parsed = ConfigSchema.safeParse(config);
  if (!parsed.success) {
    throw new Error(`Invalid config: ${parsed.error.issues.map((i) => i.message).join("; ")}`);
  }

  await ensureConfigDir();

  const configPath = getConfigPath();
  const tempPath = `${configPath}.tmp.${randomBytes(6).toString("hex")}`;

  // Write to temp file
  const json = JSON.stringify(parsed.data, null, 2);
  await writeFile(tempPath, json, "utf-8");

  // Set permissions to 600 (owner read/write only)
  // On Windows, chmod is a no-op but we call it for cross-platform consistency
  await chmod(tempPath, 0o600);

  // Atomic rename: temp -> final
  // On POSIX this is truly atomic. On Windows it's atomic if destination doesn't exist,
  // which we ensure by using a unique temp name.
  await rename(tempPath, configPath);

  return configPath;
}

/**
 * Updates an existing config with partial changes.
 * Reads current config, merges updates, adds updatedAt timestamp, writes back.
 *
 * @param updates - Partial config to merge (provider, model, apiKey, etc.)
 * @returns The updated config object
 */
export async function updateConfig(updates: Partial<Omit<Config, "version" | "createdAt" | "updatedAt">>): Promise<Config> {
  const current = await readConfig();
  if (!current) {
    throw new Error("No existing config to update. Run `glyph setup` first.");
  }

  const updated: Config = {
    ...current,
    ...updates,
    updatedAt: new Date().toISOString(),
  };

  await writeConfig(updated);
  return updated;
}