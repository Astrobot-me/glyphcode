import OpenAI from "openai";
import { z } from "zod";

export const weather_tool: OpenAI.ChatCompletionFunctionTool = {
	type: "function",
	function: {
		name: "get_weather",
		description: "Get current weather for a city",
		parameters: {
			type: "object",
			properties: { city: { type: "string" } },
			required: ["city"],
			additionalProperties: false,
		},
		strict: true, // optional, forces schema-valid args
	},
};

type getWeatherToolResponseType = {
	name: string;
	sys: { country: string };
	main: { temp: number; humidity: number };
	weather: { description: string }[];
	wind: { speed: number };
};

export const getWeather = async (city: string) => {
	const apiKey = process.env.OPENWEATHER_API_KEY;
	if (!apiKey) {
		throw new Error("OPENWEATHER_API_KEY environment variable is not set");
	}

	const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric`;

	const response = await fetch(url);
	if (!response.ok) {
		throw new Error(
			`Failed to fetch weather for ${city}: ${response.statusText}`,
		);
	}

	const data = await response.json() as getWeatherToolResponseType;

	return {
		country: data.sys.country,
		temperature: data.main.temp,
		description: data.weather[0]?.description ,
		humidity: data.main.humidity,
		windSpeed: data.wind.speed,
	};
};

// const getWeatherTool = tool({
//   name: "get_weather",
//   description: "Get the weather for a given city.",
//   parameters: z.object({ city: z.string() }),
//   async execute({ city }) {
//     return `The weather in ${city} is sunny.`;
//   },
// });
