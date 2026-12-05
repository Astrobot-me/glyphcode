import { readConfig } from "./config/read";
import { getClient } from "../provider";
import { getModel } from "../provider/model_selector";
import { PROVIDERS } from "./providers";
import pc from "picocolors";

/**
 * Theme colors matching ui/theme.ts
 */
const c = {
  leaf: pc.green,
  leafDark: pc.green,
  leafLight: pc.greenBright,
  text: pc.white,
  dim: pc.dim,
  danger: pc.red,
  warning: pc.yellow,
};

/**
 * Runs a one-shot chat query.
 * Loads config, creates client, sends prompt, prints response.
 */
export async function runChat(
  prompt: string,
  options: { model?: string; provider?: string } = {}
): Promise<void> {
  const config = await readConfig();

  if (!config) {
    console.error(c.danger("No configuration found. Run `glyph setup` first."));
    process.exit(1);
  }

  // Determine provider and model (CLI options override config)
  const providerId = options.provider ?? config.provider;
  const model = options.model ?? config.model;

  // Validate provider
  if (!PROVIDERS[providerId as keyof typeof PROVIDERS]) {
    console.error(c.danger(`Unknown provider: ${providerId}`));
    process.exit(1);
  }

  try {
    // Get client (will use config's API key)
    const client = await getClient();

    console.log(c.dim(`Provider: ${PROVIDERS[providerId as keyof typeof PROVIDERS].label}`));
    console.log(c.dim(`Model:    ${model}`));
    console.log(c.dim("─────────────────────"));
    console.log();

    // Send request
    const completion = await client.chat.completions.create({
      model,
      messages: [
        { role: "system", content: "You are a helpful coding assistant." },
        { role: "user", content: prompt },
      ],
      temperature: 0.5,
      max_tokens: 2048,
    });

    const response = completion.choices[0]?.message?.content ?? "";
    console.log(response);
  } catch (error) {
    if (error instanceof Error) {
      console.error(c.danger(`Error: ${error.message}`));
    } else {
      console.error(c.danger("Unknown error occurred"));
    }
    process.exit(1);
  }
}