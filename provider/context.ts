import type { OpenAI } from "openai";

// type LLMMessages = { 
//     role : "ai" | "human" | "tool"  | "system"
//     content : string; 
//     // push : () => void; 
//     // delete : () => void
// } 


class Context { 

    private messages: OpenAI.ChatCompletionMessageParam[] = []

    constructor() { 
        this.messages.push(
            { role: "system", content: "You are a Friendly coding agent ",}
        )
    }


    addToContext(message : OpenAI.ChatCompletionMessageParam) { 
        this.messages.push(message)
    }

    getContext() {
        return this.messages
    }

}


export const context = new Context(); 