import {EditFileInput, ListFilesInput, ReadFileInput} from "./tool";

export interface OllamaMessage {
    role: 'user' | 'assistant' | 'tool';
    content: string;
    tool_calls?: ToolCall[];
    tool_call_id?: string;
}

export interface ToolCall {
    function: {
        name: string;
        arguments: ToolInput;
    };
}

export interface OllamaTool {
    type: 'function';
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

export type ToolInput = EditFileInput | ReadFileInput | ListFilesInput;