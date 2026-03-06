import { ToolInput, ToolParameters } from "./model";

export interface ToolDefinition {
    name: string;
    description: string;
    parameters: ToolParameters;
    execute: (input: ToolInput) => Promise<string>;
}

export interface ReadFileInput {
    path: string;
}

export interface ListFilesInput {
    path?: string;
}

export interface EditFileInput {
    path: string;
    old_str: string;
    new_str: string;
}
