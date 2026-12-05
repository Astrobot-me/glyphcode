import { PROVIDERS } from "./providers";
import { getClient } from "../provider";

/**
 * Verifies an API key by making a minimal request to the provider.
 * Returns true if the key works, false otherwise.
 *
 * @param providerId - One of the supported provider IDs
 * @param apiKey - The API key to verify
 * @returns Promise<boolean> - true if valid, false if invalid/error
 */
export async function verifyKey(providerId: string, apiKey: string): Promise<boolean> {
  const provider = PROVIDERS[providerId as keyof typeof PROVIDERS];
  if (!provider) {
    throw new Error(`Unknown provider: ${providerId}`);
  }

  try {
    // Create a temporary client with the given key
    const { default: OpenAI } = await import("openai");
    const client = new OpenAI({
      baseURL: provider.baseURL,
      apiKey,
    });

    // Make a minimal verification request based on provider
    switch (providerId) {

      case "openai":
      case "openrouter":
        // OpenAI-compatible: cheap 1-token completion
        await client.chat.completions.create({
          model: provider.models[0],
          messages: [{ role: "user", content: "Hi" }],
          max_tokens: 1,
        });
        break;

      case "google":
        // Google Gemini via OpenAI-compatible endpoint
        await client.chat.completions.create({
          model: provider.models[0],
          messages: [{ role: "user", content: "Hi" }],
          max_tokens: 1,
        });
        break;

      default:
        throw new Error(`No verification method for provider: ${providerId}`);
    }

    return true;
  } catch (error) {
    // Log for debugging but don't expose sensitive info
    if (error instanceof Error) {
      // Check for specific error types
      if (error.message.includes("401") || error.message.includes("403") || error.message.includes("invalid")) {
        return false;
      }
      // Network errors, rate limits, etc. - treat as "could not verify" not "invalid key"
      console.debug(`Key verification failed for ${providerId}:`, error.message);
    }
    return false;
  }
}

/**
 * Verifies the currently configured key (from config file).
 * Used by setup wizard after user enters a key.
 */
export async function verifyCurrentConfig(): Promise<boolean> {
  const { readConfig } = await import("./config/read");
  const config = await readConfig();
  if (!config) return false;
  return verifyKey(config.provider, config.apiKey);
}