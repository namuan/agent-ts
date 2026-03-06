import { ToolDefinition } from '../interfaces/tool';
import { createReadFileTool } from './read-file';
import { createListFilesTool } from './list-files';
import { createEditFileTool } from './edit-file';

export const tools: ToolDefinition[] = [
    createReadFileTool(),
    createListFilesTool(),
    createEditFileTool(),
];