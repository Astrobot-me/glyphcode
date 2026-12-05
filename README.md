<p align="center">
  <img src="https://github.com/user-attachments/assets/f69d5d12-b1e6-43d0-852a-8281b6e64a3b" alt="glyph icon" width="150" height="150">
  <!-- <img width="1025" height="885" alt="glyphcode-icon" src="" /> -->

</p>

<h1 align="center">glyphcode</h1>

<p align="center">
  <strong>An AI coding agent for the terminal.</strong><br>
  Talk to LLMs, run tools, and get work done without leaving your shell.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/glyphcode">
    <img src="https://img.shields.io/npm/v/glyphcode?label=npm&color=22c55e" alt="npm version">
  </a>
  <a href="https://github.com/Astrobot-me/glyphcode">
    <img src="https://img.shields.io/github/stars/Astrobot-me/glyphcode?style=social" alt="GitHub stars">
  </a>
  <a href="https://github.com/Astrobot-me/glyphcode">
    <img src="https://img.shields.io/github/license/Astrobot-me/glyphcode?color=22c55e" alt="License">
  </a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/glyphcode">
    <strong>📦 npm package</strong>
  </a>
  &nbsp;|&nbsp;
  <a href="https://github.com/Astrobot-me/glyphcode">
    <strong>⭐ Star this repo</strong>
  </a>
  &nbsp;|&nbsp;
  <a href="https://github.com/Astrobot-me/glyphcode/issues">
    <strong>🐛 Report Issues</strong>
  </a>
</p>

## Features

- **Multiple providers** — Anthropic, OpenAI, Google Gemini, OpenRouter
- **Interactive TUI** — Full-screen terminal UI built with Ink/React
- **Tool calling** — Models can run tools (weather, file ops, shell, etc.)
- **Markdown rendering** — Responses render with syntax highlighting
- **Scrollable history** — Arrow keys / PgUp / PgDn to browse conversation
- **One-shot mode** — `glyph chat "question"` for quick queries
- **Config wizard** — `glyph setup` walks you through provider/model/key

## Screenshots

### Interactive TUI

![glyph TUI](https://github.com/user-attachments/assets/440533c0-fdef-4a57-8ee1-cad98e3e361f)
*The main interface showing conversation history, markdown rendering, and input area.*

![glyph setup](https://github.com/user-attachments/assets/9ee1aecf-4a92-446c-a2e8-2a61cf2512d8)
*Tool usage*

### One-shot Chat
![glyph chat](https://github.com/user-attachments/assets/2ae868f9-af4e-4aaf-a31a-3b2e0f4e920a)
*Interactive configuration wizard — select provider, model, and enter API key.*

> **Add your screenshots:** Place PNG files in `docs/snapshots/` and reference them above.
> Recommended size: 800–1200px wide for GitHub README display.

## Quick Start

```bash
# Install globally
npm i -g glyph

# Or run locally
npx glyph setup
```

```bash
# First run: configure your provider and API key
glyph setup

# Start the interactive TUI
glyph

# Quick one-off question
glyph chat "explain async/await in JavaScript"
```

## Installation

### From npm (recommended)
```bash
npm i -g glyph
# or
pnpm add -g glyph
# or
yarn global add glyph
```

### From source
```bash
git clone https://github.com/yourusername/glyph.git
cd glyph
npm install
npm run build
npm link        # makes `glyph` available globally
```

### Requirements
- **Node.js 18+** (for built-in fetch, ESM support)
- A terminal with TTY support (for the interactive TUI)

## Configuration

Run the setup wizard:
```bash
glyph setup
```

It will ask:
1. **Provider** — Anthropic, OpenAI, Google, or OpenRouter
2. **Model** — Pick from the provider's model list
3. **API Key** — Paste your key (hidden input)

Config is saved to:
- **Windows:** `%APPDATA%\.glyph\config.json`
- **macOS/Linux:** `~/.config/glyph/config.json` (or `~/.glyph/config.json`)

The file is created with **owner-only permissions (600)**.

### Non-interactive setup (CI/scripts)
```bash
# Not yet implemented — run `glyph setup` interactively
```

## Commands

| Command | Description |
|---------|-------------|
| `glyph` | Start the interactive TUI (default) |
| `glyph setup` | Interactive configuration wizard |
| `glyph config show` | Display current config (key masked) |
| `glyph config set-key` | Update just the API key |
| `glyph chat "prompt"` | One-shot query, prints response and exits |
| `glyph version` | Show version number |
| `glyph --help` | Show all commands |
| `glyph -d setup` | Enable debug logging |

### Examples

```bash
# Interactive coding session
glyph

# Quick question without TUI
glyph chat "how do I center a div in CSS?"

# Override model for one query
glyph chat "write a quicksort in Python" --model gpt-4o --provider openai

# View config
glyph config show

# Rotate API key
glyph config set-key
```

## TUI Controls

| Key | Action |
|-----|--------|
| `↑` / `↓` | Scroll history by 1 message |
| `PgUp` / `PgDn` | Scroll by page |
| `Home` / `End` | Jump to top/bottom |
| `Esc` | Interrupt current agent turn |
| `Ctrl+C` | Interrupt / quit (when idle) |
| `/exit` | Quit the app |

**Auto-scroll:** New messages auto-scroll to bottom. Scroll up to pin and read history — scroll to bottom to resume auto-scroll.

## Supported Providers

| Provider | Models | API Key Env Var |
|----------|--------|-----------------|
| **OpenAI** | GPT-4o, 4o-mini, 4-turbo, 3.5-turbo | `OPENAI_API_KEY` |
| **Google Gemini** | 1.5 Pro, 1.5 Flash | `GEMINI_API_KEY` |
| **OpenRouter** | Auto, Claude via OR, GPT via OR | `OPENROUTER_API_KEY` |

Get keys from:
- Anthropic: <https://console.anthropic.com/>
- OpenAI: <https://platform.openai.com/api-keys>
- Google: <https://aistudio.google.com/apikey>
- OpenRouter: <https://openrouter.ai/keys>

## Tools

Tools let the agent take actions. Currently built-in:

| Tool | Description |
|------|-------------|
| `weather` | Live weather lookup via OpenWeatherMap |

More tools coming (file read/write, shell, web search, etc.).

## Project Structure

```
glyph/
├── package.json
├── tsconfig.json
├── dist/                    # Built output (gitignored)
├── commands/                # CLI commands (Commander)
│   ├── index.ts            # Entry point, command registry
│   ├── setup.ts            # Interactive setup wizard
│   ├── config.ts           # config show / set-key
│   ├── chat.ts             # One-shot chat command
│   ├── verify.ts           # API key verification
│   ├── config/             # Config file layer
│   │   ├── path.ts         # Cross-platform config paths
│   │   ├── schema.ts       # Zod schema + types
│   │   ├── read.ts         # Load & validate config
│   │   └── write.ts        # Atomic write (tmp→rename, chmod 600)
│   └── catalogue/
│       └── provider.ts     # Provider catalog (models, endpoints)
├── provider/               # LLM provider runtime
│   ├── index.ts            # Lazy OpenAI client from config
│   ├── model_selector.ts   # Model resolution (async + sync)
│   └── context.ts          # Conversation context/history
├── core/
│   ├── agent.ts            # Agent loop (streaming, tools)
│   └── events.ts           # Event types
├── tools/                  # Tool definitions
│   ├── index.ts            # Registry
│   ├── types.ts            # Tool types
│   └── weather.ts          # Weather tool
├── ui/                     # Ink TUI
│   ├── App.tsx             # Root component
│   ├── useAgent.ts         # Agent ↔ React bridge
│   ├── theme.ts            # Color palette
│   ├── format.ts           # Text formatting helpers
│   ├── types.ts            # UI types
│   └── components/         # React components (Header, History, Input, etc.)
└── simple-cli/             # Legacy CLI (being phased out)
```

## Development

```bash
# Install deps
npm install

# Dev mode (runs with Bun, hot reload)
npm run dev

# Build for distribution
npm run build

# Run built version
node dist/index.js

# Type check
npx tsc --noEmit
```

### Adding a Tool

1. Create `tools/mytool.ts`:
```ts
import type { Tool } from "./types";

export const myTool: Tool = {
  name: "my_tool",
  description: "Does something useful",
  needsPermission: false,
  schema: { /* Zod schema */ },
  async run(args, signal) {
    // implementation
    return { result: "ok" };
  },
};
```

2. Register in `tools/index.ts`:
```ts
export const registry = { ..., my_tool: myTool };
export const toolDefinitions = [..., myTool.schema];
```

### Adding a Provider

Edit `commands/catalogue/provider.ts`:
```ts
export const PROVIDERS = {
  ...existing,
  myprovider: {
    label: "My Provider",
    envVar: "MYPROVIDER_API_KEY",
    models: ["model-1", "model-2"],
    baseURL: "https://api.myprovider.com/v1",
  },
} as const;
```

## Security

- **API keys** stored in `config.json` with `chmod 600` (owner read/write only)
- **Never logged** — keys are masked in all output (`••••••••a1b2`)
- **No telemetry** — nothing leaves your machine except LLM API calls
- **Verification** — `glyph setup` tests the key before saving

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `Raw mode is not supported` | Run in a real terminal (not VS Code output pane, not CI) |
| `glyph: command not found` | Reinstall: `npm i -g glyph` or add `~/.npm-global/bin` to PATH |
| `No configuration found` | Run `glyph setup` first |
| `Could not verify key` | Check key is valid; try `glyph config set-key` |
| Permission denied on config | `chmod 600 ~/.config/glyph/config.json` |

## Roadmap

- [ ] File read/write tools
- [ ] Shell command execution
- [ ] Web search tool
- [ ] Multiple config profiles (`glyph setup --profile work`)
- [ ] OS keychain storage (optional)
- [ ] Plugin system for custom tools
- [ ] Session persistence / export

## License

MIT — see [LICENSE](LICENSE) for details.

---

**Built with:** TypeScript, Node.js, Ink, Commander, @clack/prompts, Zod, OpenAI SDK, Opencode
