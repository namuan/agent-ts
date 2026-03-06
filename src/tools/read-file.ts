import * as fs from "fs/promises";
import { ToolInput } from "../interfaces/model";
import { ToolDefinition } from "../interfaces/tool";

export function createReadFileTool(): ToolDefinition {
  return {
    name: "read_file",
    description: "Read the contents of a given relative file path. Use this when you want to see what's inside a file. Do not use with directory names.",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "The relative path of a file in the working directory." },
      },
      required: ["path"],
    },
    execute: async function readFile({ path }: ToolInput): Promise<string> {
      if (!path || typeof path !== "string") throw new Error("Invalid input: expected { path: string }");
      try {
        return await fs.readFile(path, "utf-8");
      } catch (error) {
        throw new Error(`Failed to read file "${path}": ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    },
  };
}
