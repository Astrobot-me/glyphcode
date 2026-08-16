import type { OpenAI } from "openai";
import { weather_tool } from "./weather";

const tools_list: OpenAI.ChatCompletionFunctionTool[] = [
    weather_tool ,

]

export default tools_list
