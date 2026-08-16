const config = { 
    baseURL : "https://openrouter.ai/api/v1" ,
    apiKey : process.env.GATEWAY_API_KEY
}

import OpenAI from 'openai';

const client = new OpenAI(config);

export default client; 


// const response = await client.responses.create({
//   model: 'gpt-5.5',
//   instructions: 'You are a coding assistant that talks like a pirate',
//   input: 'Are semicolons optional in JavaScript?',
// });

// console.log(response.output_text);p