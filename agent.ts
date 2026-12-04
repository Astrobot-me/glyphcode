import readlineSync from "readline-sync";
import client from "./provider";
import { context } from "./provider/context";
import { registry, toolDefinitions } from "./tools";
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
			tools: toolDefinitions,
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

			// registry lookup: name -> Tool (or undefined if unknown)
			const tool = registry[call.function.name];
			let content: string;

			if (!tool) {
				content = JSON.stringify({
					error: `Unknown tool: ${call.function.name}`,
				});
			} else {
				try {
					const args = JSON.parse(call.function.arguments);
					content = JSON.stringify(await tool.run(args));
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
			tools: toolDefinitions,
			tool_choice: "auto",
		},
		{
			maxRetries: 2,
		},
	);

    msg = res.choices[0]?.message;
	console.log(msg)
}
