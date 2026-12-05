import { readConfig } from "../commands/config/read";

const FALLBACK_MODEL = "nvidia/nemotron-3.5-lightning:free";

let _cachedModel: string | null = null;

/**
 * Async: fetches model from config (or fallback). Use in async contexts (agent, commands).
 */
export async function getModel(): Promise<string> {
  if (_cachedModel) return _cachedModel;
  
  const config = await readConfig();
  
  if (config) {
    _cachedModel = config.model;
    return _cachedModel;
  }
  
  return FALLBACK_MODEL;
}

/**
 * Sync: returns cached model or fallback. Use in synchronous contexts (UI components).
 * Does NOT read config from disk.
 */
export function getModelSync(): string {
  return _cachedModel ?? FALLBACK_MODEL;
}

// Default export for backward compatibility (Header.tsx)
export default FALLBACK_MODEL;

