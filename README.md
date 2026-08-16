# sumocode

A minimal tool-calling LLM agent in TypeScript, running on [Bun](https://bun.com).

It talks to any OpenAI-compatible chat completions endpoint (currently pointed at
[OpenRouter](https://openrouter.ai)), lets the model call locally-defined tools, feeds the tool
results back, and prints the final answer. The one tool wired up today is a live weather lookup
against OpenWeatherMap.

## How it works

```
index.ts  ->  run_loop()            agent.ts
                 |
                 |-- context        provider/context.ts     system prompt + message history
                 |-- client         provider/index.ts       OpenAI SDK -> OpenRouter
                 |-- model_string   provider/model_selector.ts
                 |-- tools_list     tools/index.ts          schemas sent to the model
                 `-- getActualTool  tools/util.ts           name -> local implementation
```

The loop is deliberately simple:

1. Push the user message into `context`.
2. Call the model with `tools_list` and `tool_choice: "auto"`.
3. If the reply contains `tool_calls`, push the assistant message, then run each tool and push a
   `role: "tool"` message carrying `tool_call_id` and the JSON result.
4. Call the model a second time with the enriched context and print the answer.

Tool failures are caught and handed back to the model as `{ "error": ... }` instead of crashing
the loop.

## Setup

Install dependencies:

```bash
bun install
```

Create a `.env` in the project root:

```bash
GATEWAY_API_KEY=<your OpenRouter API key>
OPENWEATHER_API_KEY=<your OpenWeatherMap API key>
```

Bun loads `.env` automatically. `.env` is gitignored — keep it that way.

## Run

```bash
bun run index.ts
```

## Project layout

| Path | Purpose |
| --- | --- |
| [index.ts](index.ts) | Entry point; kicks off `run_loop()` |
| [agent.ts](agent.ts) | The agent loop: request → tool calls → follow-up request |
| [provider/index.ts](provider/index.ts) | OpenAI client configured for the OpenRouter base URL |
| [provider/context.ts](provider/context.ts) | `Context` class holding the system prompt and message history |
| [provider/model_selector.ts](provider/model_selector.ts) | The model id used for every request |
| [tools/index.ts](tools/index.ts) | Array of tool schemas advertised to the model |
| [tools/util.ts](tools/util.ts) | Maps a tool name from the model to the real function |
| [tools/weather.ts](tools/weather.ts) | `get_weather` schema + OpenWeatherMap implementation |
| [utils/types.ts](utils/types.ts) | Shared types (placeholder) |

## Adding a tool

1. Create `tools/<name>.ts` exporting an `OpenAI.ChatCompletionFunctionTool` schema and the
   implementing async function.
2. Add the schema to `tools_list` in [tools/index.ts](tools/index.ts).
3. Add a `case` for the tool name in `getActualTool` in [tools/util.ts](tools/util.ts).

## Changing the model

Edit `model_string` in [provider/model_selector.ts](provider/model_selector.ts) to any model id
your gateway serves. Note that tool calling only works with models that support it.

## Current limitations

- The user prompt is hardcoded in `run_loop()` — `readline-sync` is imported but not yet used for
  interactive input.
- Exactly one round of tool calls is handled; there is no loop back for chained tool use.
- Tool arguments are passed positionally as `args.city`, so every tool currently has to take a
  single `city`-shaped argument.
- `zod` is a dependency but tool arguments are not yet validated with it.
