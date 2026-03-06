import {OllamaMessage} from "./ollama";

export interface GetUserMessage {
  (): Promise<string | null>;
}

export interface ChatState {
  conversation: OllamaMessage[];
  isReadingInput: boolean;
}