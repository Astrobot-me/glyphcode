// Complete provider CATALOG - metadata for ALL supported providers
export const PROVIDERS = {
    openai: {
      label: "OpenAI",
      envVar: "OPENAI_API_KEY",
      models: ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "gpt-3.5-turbo"],
      baseURL: "https://api.openai.com/v1",
    },
    google: {
      label: "Google Gemini",
      envVar: "GEMINI_API_KEY",
      models: ["gemini-1.5-pro", "gemini-1.5-flash"],
      baseURL: "https://generativelanguage.googleapis.com/v1beta",
    },
    openrouter: {
      label: "OpenRouter",
      envVar: "OPENROUTER_API_KEY",
      models: ["openrouter/auto", "anthropic/claude-3.5-sonnet", "openai/gpt-4o"],
      baseURL: "https://openrouter.ai/api/v1",
    },
  } as const;