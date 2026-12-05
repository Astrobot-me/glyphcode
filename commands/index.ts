import { Command } from "commander";
import packageJson from "../package.json";
import React from "react";
import { runSetup } from "./setup";
import { runConfig } from "./config";
import { runChat } from "./chat";
import { readConfig } from "./config/read";

/**
 * Creates and configures the Commander program.
 */
function createProgram(): Command {
  const program = new Command();

  program
    .name("glyph")
    .description("AI coding agent for the terminal")
    .version(packageJson.version, "-v, --version", "Show version number")
    .action(async () => {
      await runTUI();
    });

  // Global options
  program
    .option("-d, --debug", "Enable debug output", false)
    .hook("preAction", (thisCommand) => {
      const opts = thisCommand.opts();
      if (opts.debug) {
        process.env.DEBUG = "glyph:*";
      }
    });

  // glyph setup
  program
    .command("setup")
    .description("Configure provider, model, and API key")
    .option("--provider <id>", "Provider ID (anthropic, openai, google, openrouter)")
    .option("--model <id>", "Model ID")
    .option("--api-key <key>", "API key (or set via env var)")
    .option("-y, --yes", "Skip confirmation prompts")
    .action(async (options) => {
      if (options.provider || options.model || options.apiKey) {
        // Non-interactive mode - not fully implemented yet
        console.error("Non-interactive setup not yet implemented. Run `glyph setup` without flags.");
        process.exit(1);
      }
      await runSetup();
    });

  // glyph config
  program
    .command("config")
    .description("Manage configuration")
    .argument("[subcommand]", "Subcommand: show, set-key")
    .action(async (subcommand, _, command) => {
      const args = command.args.slice(1); // remaining args after subcommand
      await runConfig([subcommand ?? "show", ...args]);
    })
    .addHelpText("after", `
Subcommands:
  show       Show current configuration
  set-key    Update API key interactively

Examples:
  $ glyph config show
  $ glyph config set-key
`);

  // glyph chat
  program
    .command("chat")
    .description("One-shot chat (non-interactive)")
    .argument("<prompt>", "Prompt to send to the AI")
    .option("-m, --model <id>", "Override model")
    .option("-p, --provider <id>", "Override provider")
    .action(async (prompt, options) => {
      await runChat(prompt, options);
    });

  // glyph version (handled by .version() but add explicit command too)
  program
    .command("version", { isDefault: false })
    .description("Show version number")
    .action(() => {
      console.log(packageJson.version);
    });

  return program;
}

/**
 * Runs the interactive TUI (Ink app).
 * Checks config first, shows helpful message if missing.
 */
async function runTUI(): Promise<void> {
  const config = await readConfig();

  if (!config) {
    console.log();
    console.log("  No configuration found.");
    console.log("  Run `glyph setup` to configure your provider and API key.");
    console.log();
    process.exit(1);
  }

  // Dynamic import to avoid loading Ink/React unless needed
  const { render } = await import("ink");
  const { App } = await import("../ui/App");

  render(React.createElement(App), { alternateScreen: true, exitOnCtrlC: false });
}

/**
 * Main entry point for the CLI.
 * Pass full process.argv to Commander (it expects node, script, args...).
 */
export async function runCli(argv: string[] = process.argv): Promise<void> {
  const program = createProgram();

  try {
    await program.parseAsync(argv);
  } catch (error) {
    if (error instanceof Error) {
      console.error(`Error: ${error.message}`);
    } else {
      console.error("Unknown error occurred");
    }
    process.exit(1);
  }
}