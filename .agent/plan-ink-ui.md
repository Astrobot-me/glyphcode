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

## Phase 2: Minimal Ink shell
- `index.tsx`: `render(<App />)`. Update `package.json` to `"module": "index.tsx"` and add the script `"dev": "bun run index.tsx"`. Remove `readline-sync` and `@types/readline-sync`.
- `useAgent()` hook state: `history: Item[]` (finished), `streaming: string`, `activeTools`, `status: "idle"|"running"|"awaiting_approval"`, `pendingApproval`.
  `send(text)` creates an `AbortController`, then runs `for await (const ev of runAgent(...))` and updates state with a `switch(ev.type)`. When an item finishes (`assistant_done`, `tool_result`), it moves into `history`.
- `App.tsx`: `<Static items={history}>{item => <HistoryItem/>}</Static>`, then the live region, then `<PromptInput onSubmit={send} disabled={status!=="idle"} />`.
- Milestone: type a question and see the weather tool run and the answer appear, in a loop, with no restart.

## Phase 3: Streaming and tool display
- `AssistantMessage`: a `●` bullet and the text. While streaming, render from `streaming` state. Batch fast deltas (for example a flush every 30–50 ms via ref and `setInterval`) so the terminal doesn't flicker.
- `ToolCall`: `● get_weather(Bengaluru)` with a spinner while running, then `⎿ result` below it, dimmed and cut to about 3 lines.
- `Spinner` row: `<Spinner type="dots"/> Thinking… (esc to interrupt)` plus a seconds counter.

## Phase 4: Control (interrupt and approvals)
- `useInput((input, key) => { if (key.escape) abortRef.current?.abort() })`. Pass `signal` into the OpenAI call and into `tool.run`.
- `PermissionPrompt`: when `requestApproval` is called, the hook saves `{call, resolve}` in state and renders "Allow get_weather? (y)es / (n)o / (a)lways". Pressing a key resolves the promise and the generator continues. A deny becomes a tool message: `{error:"User denied"}`. Weather won't need this, but bash and file-write tools will.
- Ctrl+C: `useApp().exit()`.

## Phase 5: Polish (whenever you want)
- Markdown in assistant messages: `marked` + `marked-terminal` (render to an ANSI string inside `<Text>`).
- `StatusBar`: model name, token usage (`stream_options: { include_usage: true }`), cwd.
- Slash commands in `PromptInput`: `/clear` (context reset plus `console.clear`), `/model`, `/help`. Parse them before calling `send`.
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
