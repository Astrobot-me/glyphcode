import { z } from "zod";

/**
 * Supported AI providers.
 * Using a const array so Zod can validate against exact values.
 */
export const PROVIDER_IDS = [
  "openai",
  "google",
  "openrouter",
] as const;

/**
 * Zod schema for the config file.
 *
 * Fields:
 * - version: config format version (for future migrations)
 * - provider: which AI provider to use
 * - model: the specific model ID (e.g. "claude-3-5-sonnet-20241022")
 * - apiKey: the provider's API key (stored in plain text, file is chmod 600)
 * - createdAt: ISO timestamp when config was created
 * - updatedAt: ISO timestamp when config was last updated (optional, added on updates)
 */
export const ConfigSchema = z.object({
  version: z.literal(1),
  provider: z.enum(PROVIDER_IDS),
  model: z.string().min(1),
  apiKey: z.string().min(1),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime().optional(),
});

/**
 * Type inferred from the schema.
 * This is what the rest of the codebase will use.
 */
export type Config = z.infer<typeof ConfigSchema>;

/**
 * Provider ID type (union of allowed strings).
 */
export type ProviderId = (typeof PROVIDER_IDS)[number];

/**
 * Validates a config object.
 * Returns { success: true, data: Config } or { success: false, error: ZodError }.
 */
export function validateConfig(data: unknown): { success: true; data: Config } | { success: false; error: z.ZodError } {
  const result = ConfigSchema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, error: result.error };
}

/**
 * Checks if a config object has the required shape (without full validation).
 * Useful for quick checks before calling validateConfig.
 */
export function isConfigLike(data: unknown): data is Partial<Config> {
  return (
    typeof data === "object" &&
    data !== null &&
    "version" in data &&
    "provider" in data &&
    "model" in data &&
    "apiKey" in data
  );
}