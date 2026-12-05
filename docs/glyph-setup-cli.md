# `glyph setup` — Plan & Spec

A beginner-friendly guide to building the `glyph setup` command: a short, good-looking wizard that asks the user which AI provider they want, which model, and their API key, then saves it so the rest of Glyph can use it.

---

## 1. What are we building?

When someone installs Glyph and runs:

```bash
glyph setup
glyph                    # Start TUI (requires creds)
glyph --help             # Show help
glyph config             # Manage configuration
glyph config set-key     # Interactive API key setup
glyph config show        # Show current config (masked)
glyph chat "prompt"      # One-shot non-interactive query
glyph version            # Show version
```

they should see a friendly step-by-step wizard in their terminal:

```
┌  glyph setup
│
◇  Select a provider
│  ● Anthropic
│  ○ OpenAI
│  ○ Google Gemini
│  ○ OpenRouter
│
◇  Select a model
│  ● some-model-name
│
◇  Paste your API key
│  ••••••••••••••••
│
◇  Key verified
│
└  All set! Run `glyph` to start.
```

When it finishes, a config file exists on their computer. Every time Glyph runs later, it reads that file to know which provider, model and key to use.

**In one sentence:** ask 3 questions, check the answers work, save them to a file.

---

## 2. Goals and non-goals

### Goals

- A setup flow that takes under a minute.
- Looks polished (colors, spinner, clear steps).
- Can be cancelled at any time (Ctrl+C) without leaving a broken config.
- Can be re-run safely to change settings later.
- Keeps the API key reasonably safe.

### Non-goals (for version 1)

- No graphical window or web UI. Terminal only.
- No multiple profiles (e.g. "work" and "personal" keys).
- No fancy OAuth / browser sign-in flows.
- No auto-updating the model list. We start with a hardcoded list.

---

## 3. Words you should know

| Term | Plain-English meaning |
|---|---|
| **CLI** | Command Line Interface: a program you use by typing commands in a terminal. |
| **Provider** | The company that hosts the AI (Anthropic, OpenAI, Google, etc.). |
| **Model** | The specific AI brain from that provider (providers have many). |
| **API key** | A secret password that proves you're allowed to use the provider's AI and tells them who to bill. |
| **Config file** | A small file on disk where Glyph remembers your choices. |
| **Prompt** | One question the wizard asks you (not an AI prompt). |
| **TTY** | A real interactive terminal. Wizards only work in one. |

---

## 4. The tools we will use

| Library | What it does | Why we picked it |
|---|---|---|
| `commander` | Defines commands like `glyph setup`, `glyph --help`. | Standard, simple, widely used. |
| `@clack/prompts` | The pretty wizard: select menus, password input, spinner, intro/outro. | This is what gives the polished look. |
| `picocolors` | Adds color to text. | Tiny and fast. |
| `zod` *(recommended)* | Checks that the config file has the right shape. | Prevents crashes from a corrupted or hand-edited config. |
| `conf` or plain `fs` | Reads and writes the config file in the right folder for each OS. | Handles paths on Windows, Mac and Linux. |
| `gradient-string` + `figlet` *(optional)* | A fancy ASCII "GLYPH" banner. | Pure decoration. Add last. |

Install:

```bash
npm i commander @clack/prompts picocolors zod
```

---

## 5. User flow (step by step)

```
glyph setup
   │
   ▼
[0] Is this an interactive terminal?  ── no ──► print error + how to set up non-interactively, exit
   │ yes
   ▼
[1] Show banner + intro
   │
   ▼
[2] Existing config found?  ── yes ──► ask: "Update it or start fresh?"
   │ no
   ▼
[3] Ask: Select provider
   │
   ▼
[4] Ask: Select model (list depends on provider)
   │
   ▼
[5] Ask: API key (hidden input)
   │
   ▼
[6] Verify key with a tiny test request (spinner)  ── fails ──► offer: retry / re-enter / save anyway
   │ ok
   ▼
[7] Show summary note (key masked) + confirm
   │
   ▼
[8] Save config file
   │
   ▼
[9] Outro: "All set!"
```

At **any** prompt, if the user presses Ctrl+C, we print "Setup cancelled" and exit **without** saving anything.

---

## 6. What gets saved (config file)

**Location:** a folder in the user's home directory.

- Mac / Linux: `~/.glyph/config.json`
- Windows: `C:\Users\<name>\.glyph\config.json`

**Contents:**

```json
{
  "version": 1,
  "provider": "anthropic",
  "model": "your-chosen-model-id",
  "apiKey": "sk-...",
  "createdAt": "2026-12-05T10:00:00.000Z"
}
```

Notes:

- `version` lets us change the file format in the future without breaking old users.
- The `provider` value is a short lowercase id, not the display name.

### Where should the API key live?

Pick one, in order of preference:

1. **Environment variable** (e.g. `ANTHROPIC_API_KEY`). If it's already set, offer to use it and don't store anything.
2. **OS keychain** via `@napi-rs/keyring`. Most secure; the config file stores only a reference.
3. **Config file with locked-down permissions** (`chmod 600` on Mac/Linux). Simplest. **Good enough for v1.**

> **Rule:** never print the full key to the terminal or logs. Show only the last 4 characters, e.g. `••••••••a1b2`.

---

## 7. Provider and model data

Keep provider info in **one place** so adding a new provider later is a 5-line change and not a hunt through the code.

```ts
// src/providers.ts
export const PROVIDERS = {
  anthropic: {
    label: "Anthropic",
    envVar: "ANTHROPIC_API_KEY",
    models: ["model-id-1", "model-id-2"],
  },
  openai: {
    label: "OpenAI",
    envVar: "OPENAI_API_KEY",
    models: ["model-id-1", "model-id-2"],
  },
  google: {
    label: "Google Gemini",
    envVar: "GEMINI_API_KEY",
    models: ["model-id-1", "model-id-2"],
  },
  openrouter: {
    label: "OpenRouter",
    envVar: "OPENROUTER_API_KEY",
    models: ["vendor/model-id-1"],
  },
} as const;
```

> Model names change often. Replace the placeholders with current ids from each provider's docs, and consider fetching the live model list from the provider later (see Future ideas).

---

## 8. Project structure

```
glyph/
├─ package.json
├─ tsconfig.json
└─ src/
   ├─ index.ts              # entry point: creates the Commander program
   ├─ commands/
   │  └─ setup.ts           # the wizard (this spec)
   ├─ config/
   │  ├─ schema.ts          # zod schema for the config file
   │  ├─ read.ts            # load + validate config
   │  └─ write.ts           # save config safely
   ├─ providers.ts          # provider and model list
   ├─ verify.ts             # test-request to check the key works
   └─ ui.ts                 # banner, colors, mask-key helper
```

**Why split it up?** `setup.ts` should only describe the *conversation*. Reading/writing files and calling APIs live elsewhere, so each file is small, testable and easy to understand.

---

## 9. Step-by-step build plan

Do these in order. Each step ends with something you can run and see.

### Step 1: Skeleton

- `npm init`, add TypeScript, create `src/index.ts`.
- Register a `setup` command with Commander that just prints "hello".
- **Done when:** `npx tsx src/index.ts setup` prints hello.

### Step 2: The wizard shell

- Add `p.intro`, `p.select` for provider, `p.outro`.
- Handle cancel with `p.isCancel`.
- **Done when:** you can pick a provider and see it echoed back.

### Step 3: Model + key prompts

- Read the model list from `providers.ts` based on the chosen provider.
- Add `p.password` with a validator (non-empty, minimum length).
- **Done when:** all three answers are collected into one object.

### Step 4: Save the config

- Create `~/.glyph/` if missing.
- Validate with zod, write JSON, set file permissions to owner-only.
- Write to a temp file first, then rename (so a crash never leaves half a file).
- **Done when:** the file appears with correct contents.

### Step 5: Re-run behavior

- If config exists, ask "Update existing config?" and pre-select current values as defaults.
- **Done when:** running setup twice doesn't clobber anything unexpectedly.

### Step 6: Verify the key

- Make a tiny, cheap request to the provider (e.g. list models, or a 1-token message).
- Wrap in `p.spinner()`; show success or a clear error.
- **Done when:** a wrong key shows a friendly message and offers to retry.

### Step 7: Polish

- Summary `p.note()` with masked key, final `p.confirm()`.
- Optional ASCII banner.
- Non-interactive mode (see section 11).

### Step 8: Wire into the rest of Glyph

- Create `loadConfig()` that the main agent calls on startup.
- If no config exists, tell the user: "Run `glyph setup` first."

---

## 10. Example code (core of the wizard)

```ts
// src/commands/setup.ts
import * as p from "@clack/prompts";
import pc from "picocolors";
import { PROVIDERS } from "../providers";
import { saveConfig } from "../config/write";
import { verifyKey } from "../verify";
import { maskKey } from "../ui";

export async function runSetup() {
  if (!process.stdin.isTTY) {
    console.error("`glyph setup` needs an interactive terminal.");
    process.exit(1);
  }

  p.intro(pc.bgCyan(pc.black(" glyph setup ")));

  const answers = await p.group(
    {
      provider: () =>
        p.select({
          message: "Select a provider",
          options: Object.entries(PROVIDERS).map(([value, v]) => ({
            value,
            label: v.label,
          })),
        }),
      model: ({ results }) =>
        p.select({
          message: "Select a model",
          options: PROVIDERS[results.provider as keyof typeof PROVIDERS].models.map(
            (m) => ({ value: m, label: m })
          ),
        }),
      apiKey: () =>
        p.password({
          message: "Paste your API key",
          validate: (v) => (!v ? "API key is required" : undefined),
        }),
    },
    {
      onCancel: () => {
        p.cancel("Setup cancelled. Nothing was saved.");
        process.exit(0);
      },
    }
  );

  const s = p.spinner();
  s.start("Verifying key");
  const ok = await verifyKey(answers.provider, answers.apiKey);
  s.stop(ok ? "Key verified" : pc.red("Could not verify key"));

  if (!ok) {
    const keep = await p.confirm({ message: "Save anyway?" });
    if (p.isCancel(keep) || !keep) return p.cancel("Nothing was saved.");
  }

  p.note(
    `Provider  ${answers.provider}\nModel     ${answers.model}\nKey       ${maskKey(answers.apiKey)}`,
    "Summary"
  );

  await saveConfig({ version: 1, ...answers, createdAt: new Date().toISOString() });
  p.outro(pc.green("All set! Run `glyph` to start."));
}
```

```ts
// src/index.ts
import { Command } from "commander";
import { runSetup } from "./commands/setup";

const program = new Command();
program.name("glyph");
program.command("setup").description("Configure provider, model and API key").action(runSetup);
program.parse();
```

---

## 11. Edge cases and error handling

| Situation | What should happen |
|---|---|
| User presses Ctrl+C | Print "Setup cancelled", exit, save nothing. |
| Not a real terminal (e.g. piped, CI) | Print a clear error and explain flags/env vars as the alternative. |
| Config file exists but is corrupted | Say so, offer to back it up as `config.json.bak` and start fresh. |
| API key invalid | Show the provider's error in plain words; offer retry / re-enter / save anyway. |
| No internet | Verification fails with a "network problem" message, not "bad key". Allow saving anyway. |
| Env var already set | Offer "Use `ANTHROPIC_API_KEY` from your environment?" |
| Config folder not writable | Show the path and a helpful hint about permissions. |
| User pastes key with spaces/newline | `.trim()` it before saving. |

### Non-interactive mode (nice to have)

For scripts and CI:

```bash
glyph setup --provider anthropic --model <id> --api-key "$KEY" --yes
```

If all flags are given, skip prompts entirely.

---

## 12. Security checklist

- [ ] Key is typed with hidden input (`p.password`).
- [ ] Key is never printed in full (summary, errors, logs).
- [ ] Config file is owner-only (`chmod 600` on Mac/Linux).
- [ ] Config folder is owner-only (`chmod 700`).
- [ ] `.glyph/` is never inside a git repo; mention adding it to `.gitignore` if the user runs setup inside a project.
- [ ] Verification request only goes to the chosen provider's official endpoint.
- [ ] Prefer environment variable or OS keychain when available.

---

## 13. Testing

**Manual test list** (run through each once):

1. Fresh machine, no config: happy path.
2. Run setup a second time: updates correctly.
3. Ctrl+C at each of the three prompts: nothing saved.
4. Wrong API key: friendly error.
5. Turn off Wi-Fi: friendly network error.
6. Corrupt `config.json` by hand: recovery offer.
7. Run in a piped context (`echo | glyph setup`): clear TTY error.

**Automated tests** (use `vitest`):

- `maskKey()` returns only the last 4 characters.
- Config schema accepts good data and rejects bad data.
- `saveConfig()` writes the file with correct permissions (use a temp directory).
- Provider list has no empty model arrays.

---

## 14. Definition of done

`glyph setup` is finished when:

- [ ] A new user can run it and finish in under a minute with no docs.
- [ ] Cancelling at any point leaves no partial config.
- [ ] Running it again updates settings instead of breaking them.
- [ ] A wrong key gives a clear, kind error message.
- [ ] The key is never shown in full anywhere.
- [ ] The main Glyph command reads the saved config and tells the user to run setup if it's missing.

---

## 15. Future ideas (after v1)

- Fetch the live model list from each provider instead of hardcoding it.
- `glyph config get/set/list` for changing one value without the whole wizard.
- `glyph doctor` to diagnose config problems.
- Multiple profiles (`glyph setup --profile work`).
- Custom base URL for self-hosted or OpenAI-compatible endpoints.
- OS keychain storage by default.
- Reuse the same styling when the Ink-based TUI launches, so setup and the main app feel consistent.

---

## 16. Quick reference

```bash
# install
npm i commander @clack/prompts picocolors zod

# run during development
npx tsx src/index.ts setup

# the config ends up here
~/.glyph/config.json
```