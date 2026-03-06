import { EditFileInput, ListFilesInput, ReadFileInput } from "./tool";

export interface ChatMessage {
  role: "user" | "assistant" | "tool";
  content: string;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
}

export interface ToolCall {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string;
  };
}

export interface ChatTool {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: ToolParameters;
  };
}

export interface ToolParameters {
  type: string;
  properties: Record<string, { type: string; description?: string }>;
  required?: string[];
}

export interface ModelConfig {
  apiKey?: string;
  baseUrl: string;
  model: string;
}

export type ToolInput = EditFileInput | ReadFileInput | ListFilesInput;
