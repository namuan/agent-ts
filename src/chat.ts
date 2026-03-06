import chalk from "chalk";
import {
  ChatRuntimeConfig,
  ChatState,
  GetUserMessage,
} from "./interfaces/chat";
import { ChatMessage, ChatTool, ToolInput } from "./interfaces/model";
import { ToolDefinition } from "./interfaces/tool";
import { fetchModelResponse } from "./model-client";

export function useChat(
  getUserMessage: GetUserMessage,
  tools: ToolDefinition[],
  runtimeConfig: ChatRuntimeConfig,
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

  function mapToModelTools(): ChatTool[] {
    return tools.map((tool) => ({
      type: "function",
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters,
      },
    }));
  }

  async function runInference(): Promise<ChatMessage> {
    let streamedContent = "";
    const message = await fetchModelResponse(
      state.conversation,
      mapToModelTools(),
      runtimeConfig.model,
      (chunk: string) => {
        streamedContent += chunk;
        process.stdout.write(chunk);
      },
    );

    // If streaming didn't output anything (e.g., no content callback was used), display the full content
    if (streamedContent === "" && message.content) {
      console.log(chalk.yellow("Assistant: ") + message.content);
    }

    return message;
  }

  async function processToolCalls(
    message: ChatMessage,
  ): Promise<ChatMessage[]> {
    if (!message.tool_calls) return [];
    const toolResults: ChatMessage[] = [];
    for (const call of message.tool_calls) {
      let input: ToolInput;
      try {
        input = JSON.parse(call.function.arguments) as ToolInput;
      } catch {
        toolResults.push({
          role: "tool",
          content: `Invalid tool arguments for "${call.function.name}"`,
          tool_call_id: call.id,
        });
        continue;
      }

      const result = await executeTool(call.function.name, input);
      toolResults.push({
        role: "tool",
        content: result.content,
        tool_call_id: call.id,
      });
      console.log(chalk.yellow("Assistant: ") + result.content);
    }
    return toolResults;
  }

  async function runChat(): Promise<void> {
    console.log(
      `Chat with ${runtimeConfig.model.model} via ${runtimeConfig.model.baseUrl} (use Ctrl+C or Ctrl+D to quit)`,
    );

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
