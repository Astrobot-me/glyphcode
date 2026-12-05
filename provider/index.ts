// provider/index.ts (future)
import { readConfig } from "../commands/config/read";
import { PROVIDERS } from "../commands/providers";
import OpenAI from 'openai';

// const config = { 
//     baseURL : "https://openrouter.ai/api/v1" ,
//     apiKey : process.env.GATEWAY_API_KEY
// }

// import OpenAI from 'openai';

// const client = new OpenAI(config);


let _client: OpenAI | null = null;

export async function getClient(): Promise<OpenAI> {
    if (_client) return _client;
    
  const config = await readConfig();
  if (!config) throw new Error("Run `glyph setup` first");
  
  const provider = PROVIDERS[config.provider];
  _client = new OpenAI({
    baseURL: provider.baseURL,
    apiKey: config.apiKey,
});
  return _client;
}



// const response = await client.responses.create({
//   model: 'gpt-5.5',
//   instructions: 'You are a coding assistant that talks like a pirate',
//   input: 'Are semicolons optional in JavaScript?',
// });

// console.log(response.output_text);p