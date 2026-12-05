import * as p from "@clack/prompts";
import pc from "picocolors";
import { PROVIDERS } from "./providers";
import type { ProviderId } from "./providers";
import { readConfig } from "./config/read";
import { writeConfig } from "./config/write";
import { updateConfig } from "./config/write";
import { verifyKey } from "./verify";
import { getConfigPath } from "./config/path";

/**
 * Theme colors matching ui/theme.ts
 * Using picocolors standard colors (no hex support in this version).
 * Closest matches:
 * - leaf (#22c55e) → green
 * - leafDark (#15803d) → green (darker, but no dark green in 16-color palette)
 * - leafLight (#86efac) → greenBright
 * - text (white) → white
 * - dim (gray) → dim/gray
 * - danger (red) → red
 * - warning (yellow) → yellow
 */
const c = {
  // Brand greens (the clover)
  leaf: pc.green,         // main brand green ~ #22c55e
  leafDark: pc.green,     // darker green (closest available)
  leafLight: pc.greenBright, // light green ~ #86efac

  // Text
  text: pc.white,
  dim: pc.dim,            // gray

  // States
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
 * Main setup wizard entry point.
 * Runs the interactive flow to configure provider, model, and API key.
 */
export async function runSetup(): Promise<void> {
  // 0. Must have interactive terminal
  if (!process.stdin.isTTY) {
    console.error(
      c.danger("`glyph setup` requires an interactive terminal (TTY).")
    );
    console.error(
      "Run with `--provider`, `--model`, `--api-key`, `--yes` flags for non-interactive use."
    );
    process.exit(1);
  }

  // 1. Intro banner - use brand green background
  p.intro(c.leafLight(c.leafDark(" glyph setup ")));

  // 2. Check for existing config
  const existing = await readConfig();
  let shouldOverwrite = false;

  if (existing) {
    const action = await p.select({
      message: `Config found at ${c.dim(getConfigPath())}. What would you like to do?`,
      options: [
        { value: "update", label: "Update existing config" },
        { value: "fresh", label: "Start fresh (overwrite)" },
        { value: "cancel", label: "Cancel" },
      ],
    });

    if (p.isCancel(action) || action === "cancel") {
      p.cancel("Setup cancelled. Nothing was changed.");
      process.exit(0);
    }
    shouldOverwrite = action === "fresh";
  }

  // 3. Provider selection
  const providerId = await p.select({
    message: "Select a provider",
    options: Object.entries(PROVIDERS).map(([value, v]) => ({
      value,
      label: v.label,
      hint: shouldOverwrite ? undefined : existing?.provider === value ? " (current)" : undefined,
    })),
    initialValue: shouldOverwrite ? undefined : existing?.provider,
  }) as ProviderId;

  if (p.isCancel(providerId)) {
    p.cancel("Setup cancelled. Nothing was saved.");
    process.exit(0);
  }

  const provider = PROVIDERS[providerId as keyof typeof PROVIDERS];

  // 4. Model selection (depends on provider)
  const model = await p.select({
    message: `Select a ${provider.label} model`,
    options: provider.models.map((m) => ({
      value: m,
      label: m,
      hint: !shouldOverwrite && existing?.model === m ? " (current)" : undefined,
    })),
    initialValue: !shouldOverwrite ? existing?.model : undefined,
  });

  if (p.isCancel(model)) {
    p.cancel("Setup cancelled. Nothing was saved.");
    process.exit(0);
  }

  // 5. API key input (hidden)
  const apiKey = await p.password({
    message: `Paste your ${provider.label} API key`,
    validate: (value) => {
      if (!value || value.trim().length === 0) return "API key is required";
      if (value.trim().length < 10) return "API key looks too short";
      return undefined;
    },
    mask: "*",
  });

  if (p.isCancel(apiKey)) {
    p.cancel("Setup cancelled. Nothing was saved.");
    process.exit(0);
  }

  // 6. Verify key with spinner
  const spinner = p.spinner();
  spinner.start(`Verifying ${provider.label} API key...`);

  const isValid = await verifyKey(providerId, apiKey.trim());

  if (isValid) {
    spinner.stop(c.leaf("Key verified successfully"));
  } else {
    spinner.stop(c.danger("Could not verify key"));

    // Offer options
    const action = await p.select({
      message: "Key verification failed. What would you like to do?",
      options: [
        { value: "retry", label: "Re-enter API key" },
        { value: "save", label: "Save anyway (key might still work)" },
        { value: "cancel", label: "Cancel setup" },
      ],
    });

    if (p.isCancel(action) || action === "cancel") {
      p.cancel("Setup cancelled. Nothing was saved.");
      process.exit(0);
    }

    if (action === "retry") {
      // Recursively restart setup (simple approach)
      return runSetup();
    }
    // action === "save" -> continue
  }

  // 7. Summary + confirmation
  p.note(
    `Provider  ${provider.label}\nModel     ${model}\nKey       ${maskKey(apiKey.trim())}`,
    c.leafLight("Summary")
  );

  const confirm = await p.confirm({
    message: "Save this configuration?",
    initialValue: true,
  });

  if (p.isCancel(confirm) || !confirm) {
    p.cancel("Setup cancelled. Nothing was saved.");
    process.exit(0);
  }

  // 8. Save config
  const configData = {
    version: 1 as const,
    provider: providerId,
    model,
    apiKey: apiKey.trim(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  try {
    if (shouldOverwrite || !existing) {
      await writeConfig(configData);
    } else {
      await updateConfig({ provider: providerId, model, apiKey: apiKey.trim() });
    }
  } catch (error) {
    p.cancel(c.danger(`Failed to save config: ${error instanceof Error ? error.message : String(error)}`));
    process.exit(1);
  }

  // 9. Outro
  p.outro(c.leaf("All set! Run `glyph` to start."));
}