let model_string = "nvidia/nemotron-3.5-lightning:free"


import { readConfig } from "../commands/config/read";

let _cachedModel: string | null = null;

export async function getModel(): Promise<string> {
  if (_cachedModel) return _cachedModel;
  
  const config = await readConfig();
  
  if (config) {
    _cachedModel = config.model;
    return _cachedModel;
  }
  
  // Fallback for backward compatibility
  return "nvidia/nemotron-3.5-lightning:free";
}

// Keep default export for existing imports
model_string = await getModel();

export default model_string