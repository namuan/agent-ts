import chalk from "chalk";
import {ChatState, GetUserMessage} from "./interfaces/chat";
import {OllamaMessage, OllamaTool, ToolInput,} from "./interfaces/ollama";
import {ToolDefinition} from "./interfaces/tool";
import {fetchOllamaResponse} from "./ollama-client";

export function useChat(
  getUserMessage: GetUserMessage,
  tools: ToolDefinition[],
) {
  let state: ChatState = { conversation: [], isReadingInput: true };

  async function executeTool(
    name: string,
    input: ToolInput,
  ): Promise<{ content: string; isError: boolean }> {
    const tool = tools.find((t) => t.name === name);
    if (!tool) return { content: `Tool "${name}" not found`, isError: true };

    console.log(chalk.green(`tool: ${name}(${JSON.stringify(input)})`));
    try {
      const content = await tool.execute(input);
      return { content, isError: false };
    } catch (error) {
      const content =
        error instanceof Error ? error.message : "Tool execution failed";
      return { content, isError: true };
    }
  }

  function mapToOllamaTools(): OllamaTool[] {
    return tools.map((tool) => ({
      type: "function",
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters,
      },
    }));
  }

  async function runInference(): Promise<OllamaMessage> {
    return await fetchOllamaResponse(state.conversation, mapToOllamaTools());
  }

  async function processToolCalls(
    message: OllamaMessage,
  ): Promise<OllamaMessage[]> {
    if (!message.tool_calls) return [];
    const toolResults: OllamaMessage[] = [];
    for (const call of message.tool_calls) {
      const result = await executeTool(
        call.function.name,
        call.function.arguments,
      );
      toolResults.push({
        role: "tool",
        content: result.content,
        tool_call_id: call.function.name, // Proxy for tool_call_id
      });
      console.log(chalk.yellow("Ollama: ") + result.content);
    }
    return toolResults;
  }

  async function runChat(): Promise<void> {
    console.log("Chat with Ollama (use Ctrl+C or Ctrl+D to quit)");

    while (true) {
      if (state.isReadingInput) {
        process.stdout.write(chalk.blue("You: "));
        process.stdout.write("\r\n");
        const userInput = await getUserMessage();
        if (userInput === null) {
          console.log("Goodbye!");
          return;
        }
        if (userInput.trim() === "") continue;

        state = {
          ...state,
          conversation: [
            ...state.conversation,
            { role: "user", content: userInput },
          ],
        };
      }

      try {
        const message = await runInference();
        state = {
          ...state,
          conversation: [
            ...state.conversation,
            {
              role: "assistant",
              content: message.content,
              tool_calls: message.tool_calls,
            },
          ],
        };

        const hasToolCalls =
          message.tool_calls && message.tool_calls.length > 0;
        if (!hasToolCalls)
          console.log(chalk.yellow("Ollama: ") + message.content);

        const toolResults = await processToolCalls(message);
        state = {
          ...state,
          isReadingInput: toolResults.length === 0,
          conversation: [...state.conversation, ...toolResults],
        };

        if (toolResults.length === 0) continue;
      } catch (error) {
        console.error(
          "Error:",
          error instanceof Error ? error.message : "Unknown error",
        );
        return;
      }
    }
  }

  return { runChat };
}
