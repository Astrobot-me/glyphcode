import readlineSync from "readline-sync";
import client from "./provider";
import { context } from "./provider/context";
import tools_list from "./tools";
import { getActualTool } from "./tools/util";
import model_string from "./provider/model_selector";

export async function run_loop() {
	context.addToContext({
		role: "user",
		content: "How's the weather at Bengaluru ? ",
	});

	let res = await client.chat.completions.create(
		{
			model: model_string,
			messages: context.getContext(),
			temperature: 0.5,
			tools: tools_list,
			tool_choice: "auto",
		},
		{
			maxRetries: 2,
		},
	);

    
	let msg = res.choices[0]?.message;
	console.log(msg)

	if (msg?.tool_calls?.length) {
		context.addToContext(msg); // IMPORTANT: push the assistant msg itself first

		for (const call of msg.tool_calls) {
			if (call.type !== "function") continue;

			// switch-based lookup: name -> the actual fn (or undefined if unknown)
			const tool_fn = getActualTool(call.function.name);
			let content: string;

			if (!tool_fn) {
				content = JSON.stringify({
					error: `Unknown tool: ${call.function.name}`,
				});
			} else {
				try {
					const args = JSON.parse(call.function.arguments);
					content = JSON.stringify(await tool_fn(args.city));
				} catch (err) {
					// Hand the failure back to the model instead of crashing the loop.
					content = JSON.stringify({ error: String(err) });
				}
			}

			context.addToContext({
				role: "tool",
				tool_call_id: call.id, // must match
				content,
			});
		}
	}


    console.log('-------------- After tool call----------------')

    res = await client.chat.completions.create(
		{
			model: model_string,
			messages: context.getContext(),
			temperature: 0.5,
			tools: tools_list,
			tool_choice: "auto",
		},
		{
			maxRetries: 2,
		},
	);

    msg = res.choices[0]?.message;
	console.log(msg)
}
