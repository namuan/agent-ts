import { ChatMessage, ModelConfig } from "./model";

export interface GetUserMessage {
  (): Promise<string | null>;
}

export interface ChatState {
  conversation: ChatMessage[];
  isReadingInput: boolean;
}

export interface ChatRuntimeConfig {
  model: ModelConfig;
}
