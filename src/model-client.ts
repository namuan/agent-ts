import axios from "axios";
import { ChatMessage, ChatTool, ModelConfig } from "./interfaces/model";

const DEFAULT_BASE_URL = "http://127.0.0.1:8080/v1";
const DEFAULT_MODEL = "gpt-4o-mini";
const DEFAULT_API_KEY = "";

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
): Promise<ChatMessage> {
  const url = buildChatCompletionsUrl(config.baseUrl);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (config.apiKey) {
    headers.Authorization = `Bearer ${config.apiKey}`;
  }

  try {
    const response = await axios.post<ChatCompletionsResponse>(
      url,
      {
        model: config.model,
        messages,
        tools,
        tool_choice: "auto",
        stream: false,
      },
      { headers },
    );

    const message = response.data.choices?.[0]?.message;
    if (!message) {
      throw new Error("No message returned by model provider");
    }

    return {
      role: "assistant",
      content: message.content ?? "",
      tool_calls: message.tool_calls,
    };
  } catch (error) {
    throw new Error(
      `Model API error: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
}
