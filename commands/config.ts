import * as p from "@clack/prompts";
import pc from "picocolors";
import { readConfig } from "./config/read";
import { updateConfig } from "./config/write";
import { getConfigPath } from "./config/path";
import { PROVIDERS } from "./providers";
import { verifyKey } from "./verify";

/**
 * Theme colors matching ui/theme.ts (picocolors version)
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
 * Masks an API key for display (shows only last 4 chars).
 */
function maskKey(key: string): string {
  if (key.length <= 8) return "••••••••";
  return "•".repeat(key.length - 4) + key.slice(-4);
}

/**
 * Shows the current configuration.
 */
export async function runConfigShow(): Promise<void> {
  const config = await readConfig();

  if (!config) {
    console.log(c.dim("No configuration found. Run `glyph setup` to create one."));
    return;
  }

  const provider = PROVIDERS[config.provider as keyof typeof PROVIDERS];

  console.log();
  console.log(c.leafLight("Current Configuration"));
  console.log(c.dim("─────────────────────"));
  console.log(`Config file: ${c.dim(getConfigPath())}`);
  console.log(`Provider:    ${provider?.label ?? config.provider}`);
  console.log(`Model:       ${config.model}`);
  console.log(`API Key:     ${maskKey(config.apiKey)}`);
  console.log(`Created:     ${new Date(config.createdAt).toLocaleString()}`);
  if (config.updatedAt) {
    console.log(`Updated:     ${new Date(config.updatedAt).toLocaleString()}`);
  }
  console.log();
}

/**
 * Interactive flow to update just the API key.
 */
export async function runConfigSetKey(): Promise<void> {
  if (!process.stdin.isTTY) {
    console.error(c.danger("`glyph config set-key` requires an interactive terminal (TTY)."));
    process.exit(1);
  }

  const config = await readConfig();
  if (!config) {
    console.log(c.dim("No configuration found. Run `glyph setup` to create one."));
    return;
  }

  const provider = PROVIDERS[config.provider as keyof typeof PROVIDERS];

  p.intro(c.leafLight(c.leafDark(" glyph config set-key ")));

  console.log(c.dim(`Current provider: ${provider?.label ?? config.provider}`));
  console.log(c.dim(`Current model:    ${config.model}`));
  console.log();

  const apiKey = await p.password({
    message: `Paste your new ${provider?.label ?? config.provider} API key`,
    validate: (value) => {
      if (!value || value.trim().length === 0) return "API key is required";
      if (value.trim().length < 10) return "API key looks too short";
      return undefined;
    },
    mask: "*",
  });

  if (p.isCancel(apiKey)) {
    p.cancel("Cancelled. API key not changed.");
    process.exit(0);
  }

  const spinner = p.spinner();
  spinner.start(`Verifying ${provider?.label ?? config.provider} API key...`);

  const isValid = await verifyKey(config.provider, apiKey.trim());

  if (isValid) {
    spinner.stop(c.leaf("Key verified successfully"));
  } else {
    spinner.stop(c.danger("Could not verify key"));

    const action = await p.select({
      message: "Key verification failed. What would you like to do?",
      options: [
        { value: "retry", label: "Re-enter API key" },
        { value: "save", label: "Save anyway (key might still work)" },
        { value: "cancel", label: "Cancel" },
      ],
    });

    if (p.isCancel(action) || action === "cancel") {
      p.cancel("Cancelled. API key not changed.");
      process.exit(0);
    }

    if (action === "retry") {
      return runConfigSetKey();
    }
  }

  try {
    await updateConfig({ apiKey: apiKey.trim() });
  } catch (error) {
    p.cancel(c.danger(`Failed to save config: ${error instanceof Error ? error.message : String(error)}`));
    process.exit(1);
  }

  p.outro(c.leaf("API key updated successfully!"));
}

/**
 * Entry point for `glyph config` subcommands.
 */
export async function runConfig(args: string[]): Promise<void> {
  const subcommand = args[0];

  switch (subcommand) {
    case "show":
      await runConfigShow();
      break;
    case "set-key":
      await runConfigSetKey();
      break;
    default:
      console.log(c.dim("Usage: glyph config <subcommand>"));
      console.log();
      console.log("Subcommands:");
      console.log("  show      Show current configuration");
      console.log("  set-key   Update API key interactively");
      console.log();
      console.log("Run `glyph config <subcommand> --help` for more info.");
      process.exit(1);
  }
}