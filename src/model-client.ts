import axios from "axios";
import { ChatMessage, ChatTool, ModelConfig } from "./interfaces/model";

const DEFAULT_BASE_URL = "http://127.0.0.1:2276/v1";
const DEFAULT_MODEL = "unsloth/Qwen3.5-2B-GGUF:UD-Q8_K_XL";
const DEFAULT_STREAM = true;
const DEFAULT_API_KEY = "";

interface StreamDelta {
  content?: string;
  tool_calls?: Array<{
    id: string;
    type: "function";
    function: {
      name?: string;
      arguments?: string;
    };
  }>;
}

interface StreamChoice {
  delta: StreamDelta;
}

interface StreamChunk {
  choices: StreamChoice[];
}

interface ChatCompletionsResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
      role?: "assistant";
      tool_calls?: ChatMessage["tool_calls"];
    };
  }>;
}

function normalizeBaseUrl(baseUrl?: string): string {
  const trimmed = (baseUrl || DEFAULT_BASE_URL).trim();
  return trimmed.endsWith("/") ? trimmed : `${trimmed}/`;
}

function buildChatCompletionsUrl(baseUrl?: string): string {
  return new URL("chat/completions", normalizeBaseUrl(baseUrl)).toString();
}

function firstDefinedValue(
  ...values: Array<string | undefined>
): string | undefined {
  return values.find((value) => value !== undefined && value.trim() !== "");
}

export function resolveModelConfig(
  overrides: Partial<ModelConfig> = {},
): ModelConfig {
  return {
    apiKey: firstDefinedValue(
      overrides.apiKey,
      process.env.LLM_API_KEY,
      process.env.API_KEY,
      process.env.APP_KEY,
      process.env.OPENAI_API_KEY,
      DEFAULT_API_KEY,
    ),
    baseUrl: firstDefinedValue(
      overrides.baseUrl,
      process.env.LLM_BASE_URL,
      process.env.BASE_URL,
      DEFAULT_BASE_URL,
    )!,
    model: firstDefinedValue(
      overrides.model,
      process.env.LLM_MODEL,
      process.env.MODEL,
      DEFAULT_MODEL,
    )!,
  };
}

export async function fetchModelResponse(
  messages: ChatMessage[],
  tools: ChatTool[],
  config: ModelConfig,
  onChunk?: (content: string) => void,
): Promise<ChatMessage> {
  const url = buildChatCompletionsUrl(config.baseUrl);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (config.apiKey) {
    headers.Authorization = `Bearer ${config.apiKey}`;
  }

  try {
    console.log("Debug: Sending request to:", url);
    console.log(
      "Debug: Request payload:",
      JSON.stringify(
        {
          model: config.model,
          messages,
          tools,
          tool_choice: "auto",
          stream: DEFAULT_STREAM,
        },
        null,
        2,
      ),
    );
    const response = await axios.post(
      url,
      {
        model: config.model,
        messages,
        tools,
        tool_choice: "auto",
        stream: DEFAULT_STREAM,
      },
      {
        headers,
        responseType: DEFAULT_STREAM ? "stream" : "json",
      },
    );

    if (!DEFAULT_STREAM) {
      const data = response.data as ChatCompletionsResponse;
      const message = data.choices?.[0]?.message;
      if (!message) {
        throw new Error("No message returned by model provider");
      }
      return {
        role: "assistant",
        content: message.content ?? "",
        tool_calls: message.tool_calls,
      };
    }

    // Handle streaming response
    let fullContent = "";
    const toolCalls: ChatMessage["tool_calls"] = [];
    let currentToolCall: {
      id: string;
      type: "function";
      function: { name: string; arguments: string };
    } | null = null;

    const stream = response.data as NodeJS.ReadableStream;

    for await (const chunk of stream) {
      const lines = chunk
        .toString()
        .split("\n")
        .filter((line) => line.trim() !== "");

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const data = line.slice(6);

          if (data === "[DONE]") {
            continue;
          }

          try {
            const parsed = JSON.parse(data) as StreamChunk;
            const delta = parsed.choices?.[0]?.delta;

            if (delta?.content) {
              fullContent += delta.content;
              if (onChunk) {
                onChunk(delta.content);
              } else {
                process.stdout.write(delta.content);
              }
            }

            if (delta?.tool_calls) {
              for (const toolCall of delta.tool_calls) {
                if (toolCall.function?.name) {
                  currentToolCall = {
                    id: toolCall.id || `call_${Date.now()}`,
                    type: "function",
                    function: {
                      name: toolCall.function.name,
                      arguments: toolCall.function.arguments || "",
                    },
                  };
                  toolCalls.push(currentToolCall);
                } else if (currentToolCall && toolCall.function?.arguments) {
                  currentToolCall.function.arguments +=
                    toolCall.function.arguments;
                }
              }
            }
          } catch (e) {
            // Skip malformed JSON
          }
        }
      }
    }

    if (!onChunk) {
      console.log(); // New line after streaming only if we wrote directly
    }

    return {
      role: "assistant",
      content: fullContent,
      tool_calls: toolCalls.length > 0 ? toolCalls : undefined,
    };
  } catch (error) {
    let errorMessage = error instanceof Error ? error.message : "Unknown error";
    let responseBody = "";

    // Check if it's an AxiosError with response
    if (
      typeof error === "object" &&
      error !== null &&
      "response" in error &&
      error.response
    ) {
      const axiosError = error as any;
      responseBody = `\nResponse status: ${axiosError.response.status}\nResponse data: ${JSON.stringify(axiosError.response.data, null, 2)}`;
    }

    const stackTrace =
      error instanceof Error && error.stack ? `\n${error.stack}` : "";
    throw new Error(
      `Model API error: ${errorMessage}${responseBody}${stackTrace}`,
    );
  }
}
