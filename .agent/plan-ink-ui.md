# Plan: Claude Code–style terminal UI for sumocode (Ink + React)

## Context
sumocode has a working one-shot agent (`agent.ts`): a hardcoded prompt, one model call, tool calls run, a second model call, then `console.log`. Ink 8, React 19, ink-spinner and ink-text-input are installed. The goal is an interactive TUI like Claude Code: a scrolling transcript, streamed replies, visible tool calls, an input box, a spinner, Esc to interrupt and approval prompts for tools. It also has to keep working as more tools are added.

The main idea: **the agent core must not know about the UI.** The core emits *events*. The UI is a React tree that turns those events into state and renders it. Every Claude Code–like TUI is built this way.

```
 user input ──► Agent core (async generator) ──events──► useAgent hook (state) ──► Ink components
                    ▲                                                                 │
                    └───────── approve/deny, abort (AbortController) ◄────────────────┘
```

## How Claude Code's screen is built (the Ink concepts you need)

```
┌ <Static> ─ finished items, printed ONCE, then left to the terminal's scrollback ┐
│ > How's the weather in Bengaluru?                                              │
│ ● get_weather(city: "Bengaluru")                                               │
│   ⎿ 24°C, scattered clouds                                                     │
│ ● It's 24°C with scattered clouds…                                             │
└────────────────────────────────────────────────────────────────────────────────┘
  ● The assistant message streaming right now…   ← live region (re-rendered every update)
  ⠋ Thinking… (esc to interrupt)                 ← <Spinner>
╭──────────────────────────────────────────────╮
│ > type here_                                  │ ← <TextInput> in a <Box borderStyle="round">
╰──────────────────────────────────────────────╯
  model: nemotron · ? for shortcuts               ← status line
```

- **`<Static items={…}>`**: Ink writes each item once and never redraws it. This keeps long chats fast, and it is why Claude Code's history is ordinary terminal scrollback. Finished messages go here.
- **Live region**: everything outside `<Static>` is redrawn on each state change. Keep it small: the streaming message, the spinner, a permission prompt and the input.
- **`useInput`**: global key handling (Esc to abort, Ctrl+C to exit, y/n for approvals).
- **`<Box>`** works like flexbox (`flexDirection`, `paddingLeft`, `borderStyle`). **`<Text>`** takes color, bold and dimColor.
- **Raw mode**: Ink takes over stdin, so `readline-sync` must be removed. It blocks stdin and will clash with Ink.

## Target file layout
```
index.tsx                 render(<App/>)  (replaces index.ts)
core/
  events.ts               AgentEvent + RunOptions contract   (done)
  agent.ts                runAgent(): async generator, loops until there are no tool calls   (done)
  context.ts              (move from provider/context.ts; add clear()/reset)
tools/
  types.ts                Tool type + toOpenAI()   (done)
  weather.ts              exports weatherTool       (done)
  index.ts                tools[] → registry + toolDefinitions   (done)
provider/                 unchanged (client, model_selector)
ui/
  App.tsx                 layout: <Static> history + live region + input
  useAgent.ts             hook: runs the generator, turns events into React state
  components/
    UserMessage.tsx  AssistantMessage.tsx  ToolCall.tsx
    Spinner.tsx  PromptInput.tsx  PermissionPrompt.tsx  StatusBar.tsx
```

## Phase 1: Separate the agent core from the UI (DONE)
1. **Tool format: DONE.** The `switch` in `tools/util.ts` is gone and that file is deleted. `agent.ts` now does `registry[call.function.name]` and `tool.run(args)`, with no hardcoded `args.city`.
   ```ts
   // tools/types.ts
   export type Tool = {
     name: string;
     description: string;
     parameters: Record<string, unknown>;   // JSON schema
     needsPermission: boolean;              // read-only: false, shell/file-write: true
     run: (args: any, signal?: AbortSignal) => Promise<unknown>;
   };
   export const toOpenAI = (t: Tool): OpenAI.ChatCompletionFunctionTool => ...
   ```
   - `tools/index.ts` holds `const tools: Tool[] = [weatherTool]` and exports `registry` (name → Tool, built from the array so each name is written once) and `toolDefinitions` (sent to the model).
   - `tools/weather.ts` exports `weatherTool`; `getWeather` is unchanged.
   - To add a tool: create one file that exports a `Tool`, then add it to the `tools` array.
   - Later: optional `summarize(args)` for the UI's one-liner, and zod schemas via `z.toJSONSchema()`.
2. **Event contract: DONE** (`core/events.ts`).
   - `AgentEvent` (core → UI): `text_delta`, `assistant_done`, `tool_start`, `tool_result` (with `name`), `error`, `turn_done` (with `reason: "complete" | "aborted" | "error"`).
   - `RunOptions` (UI → core): `signal: AbortSignal` and `requestApproval(req) => Promise<"allow" | "deny" | "always">`.
3. **`runAgent(userText, { signal, requestApproval })`: DONE** (`core/agent.ts`; old `agent.ts` deleted; `index.ts` is a temporary readline front end that prints events, Ctrl+C interrupts). Also handles: tool-call chunks collected by `index`, `MAX_STEPS = 25`, `{error:"Interrupted by user"}` replies for unanswered tool calls after an abort, and a session set for "always" approvals.
   - add the user message to `context`
   - `while (true)`: call `client.chat.completions.create({ …, stream: true }, { signal })`. Yield `text_delta` for each content chunk, and collect `tool_calls` deltas by `index`, since name and argument fragments arrive in pieces.
   - Add the assistant message (including `tool_calls`) to the context.
   - If there are no tool calls, yield `turn_done` and return.
   - For each call: `registry[name]`, then `JSON.parse` the args. If `tool.needsPermission`, `await requestApproval(call)`. The UI resolves this promise. Then yield `tool_start`, `tool.run(args, signal)`, yield `tool_result`, and add the `role:"tool"` message. Loop again.
   - Wrap everything in try/catch. An `AbortError` should end the turn cleanly, not crash.
   This replaces the copy-pasted two-call block in `agent.ts` with a real loop.

## Phases 2–4: Ink UI (DONE, built together)
- `index.tsx` → `render(<App />, { exitOnCtrlC: false })`. Scripts: `bun run dev` (Ink), `bun run cli` (plain `simple-cli/index.ts`).
- `ui/types.ts`: `HistoryItem` (user | assistant | tool | error | info) and `RunningTool`.
- `ui/format.ts`: `formatArgs()` (`city: "Bengaluru"`), `shortenOutput()` (3 lines / 300 chars).
- `ui/useAgent.ts`: runs `runAgent`, one `switch` over events → state (`history`, `streamingText`, `runningTool`, `status`, `pendingApproval`). Text deltas are buffered in a ref and copied to the screen every 40 ms. Actions: `send`, `interrupt` (answers a pending approval with "deny", then aborts), `answerApproval`.
- `ui/App.tsx`: `<Static>` history → streaming text → `LiveTool` → `Thinking` → `PermissionPrompt` → `PromptInput`. Esc interrupts; Ctrl+C interrupts or quits; `/exit` quits.
- `ui/components/`: `HistoryRow` (+ `AssistantMessage`), `LiveTool`, `Thinking`, `PromptInput`, `PermissionPrompt`.
- Core fix found while testing: the OpenAI SDK ends the stream quietly on abort, so `runAgent` checks `signal.aborted` after each stream (keeps partial text, yields `turn_done: aborted`).
- Removed `readline-sync`; added `@types/react`.

## Look & layout (DONE)
- App renamed to **glyph** (`package.json` name + `version: 0.1.0`, shown in the header).
- `ui/theme.ts`: every color in one place (leafLight / leaf / leafDark greens, dim, danger, warning).
- `ui/components/Logo.tsx`: pixel-art three-leaf clover (16×12 pixels) from a `PIXELS` string grid ("o" dark outline/stem, "#" leaf, "w" white shine, "." empty). Drawn with half-blocks (`▀`: text color = top pixel, background = bottom pixel) so it is 16 columns × 6 lines.
- `ui/components/Header.tsx`: logo + "glyph vX", model name, cwd.
- Full-height layout: `render(..., { alternateScreen: true })`; root `Box height={rows}` from `useWindowSize()`; main bordered box (header + transcript) grows, input box pinned at the bottom.
- `<Static>` removed: transcript is a `flexGrow` box with `justifyContent="flex-end"` + `overflow="hidden"`; every row has `flexShrink={0}` so old rows are clipped at the top instead of squeezed. Only the last 50 rows are drawn.
- Trade-off: no terminal scrollback. Add PageUp/PageDown scrolling later (Phase 5).

## Phase 5: Polish (whenever you want)
- Markdown in assistant messages: `marked` + `marked-terminal` (render to an ANSI string inside `<Text>`).
- `StatusBar`: model name, token usage (`stream_options: { include_usage: true }`), cwd.
- Slash commands in `PromptInput`: `/clear` (context reset plus `console.clear`), `/model`, `/help`. Parse them before calling `send`.
- PageUp/PageDown to scroll the transcript (needed since there is no scrollback in the full-screen layout).
- Input history with ↑/↓, and multiline input (eventually a custom input instead of ink-text-input).
- A welcome banner as the first `<Static>` item.

## Critical files
- Modify: `index.ts` (becomes `index.tsx`), `provider/context.ts`, `package.json`
- Deleted: `tools/util.ts` (done). Still to delete: `utils/types.ts` (empty)
- New: `ui/**` (`tools/types.ts`, `core/events.ts` done)
- Reuse as is: `provider/index.ts` (client), `provider/model_selector.ts`, `weather.ts`'s `getWeather` logic, `Context` class
- `tsconfig.json` already has `"jsx": "react-jsx"`, so no change is needed.

## Verification
1. `bun run dev` shows the input box and status line.
2. Ask "weather in Bengaluru?". The spinner shows, then the `● get_weather(Bengaluru)` row with its result, then the streamed answer. Finished items stay in scrollback.
3. A follow-up question ("and in Delhi?") uses the existing context, so the loop is multi-turn.
4. Press Esc during a long reply. Streaming stops, the status goes back to idle and the app doesn't crash.
5. Temporarily set `needsPermission: true` on weather. The y/n prompt appears, and n gives the model a "denied" result that it responds to.
6. `bunx tsc --noEmit` passes.
