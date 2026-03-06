import axios from "axios";
import { OllamaMessage, OllamaTool } from "./interfaces/ollama";

const API_URL = "http://localhost:11434/api/chat";
const MODEL = "llama3.1";

export async function fetchOllamaResponse(
  messages: OllamaMessage[],
  tools: OllamaTool[],
  config: { apiUrl?: string; model?: string } = {},
): Promise<OllamaMessage> {
  const url = config.apiUrl || API_URL;
  const model = config.model || MODEL;

  try {
    const response = await axios.post(
      url,
      {
        model,
        messages,
        tools,
        stream: false,
        options: { max_tokens: 1024 },
      },
      {
        headers: { "Content-Type": "application/json" },
      },
    );

    return response.data.message as OllamaMessage;
  } catch (error) {
    throw new Error(
      `Ollama API error: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
}
