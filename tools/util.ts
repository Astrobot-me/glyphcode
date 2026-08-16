import { getWeather } from "./weather";

export function getActualTool (tool_name :string) { 

    switch (tool_name)  {

        case "get_weather":
            return getWeather
    }
}