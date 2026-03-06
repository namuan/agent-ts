import * as fs from "fs/promises";
import { ToolInput } from "../interfaces/model";
import { ToolDefinition } from "../interfaces/tool";
import { createNewFile } from "../utils/file";

export function createEditFileTool(): ToolDefinition {
  return {
    name: "edit_file",
    description: `
      Make edits to a text file.
      Replaces 'old_str' with 'new_str' in the given file. 'old_str' and 'new_str' MUST be different from each other.
      If the file specified with path doesn't exist, it will be created.
    `,
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "The path to the file" },
        old_str: { type: "string", description: "Text to search for - must match exactly and must only have one match exactly" },
        new_str: { type: "string", description: "Text to replace old_str with" },
      },
      required: ["path", "old_str", "new_str"],
    },
    execute: async function editFile({ path, old_str, new_str }: any): Promise<string> {
      if (!path || old_str === new_str) throw new Error("Invalid input parameters");
      if (typeof path !== "string" || typeof old_str !== "string" || typeof new_str !== "string") {
        throw new Error("Invalid input: expected { path: string, old_str: string, new_str: string }");
      }

      try {
        let content: string;
        try {
          content = await fs.readFile(path, "utf-8");
        } catch (error) {
          if (error instanceof Error && error.message.includes("ENOENT") && old_str === "") return await createNewFile(path, new_str);
          throw error;
        }

        const newContent = content.replace(old_str, new_str);
        if (content === newContent && old_str !== "") throw new Error("old_str not found in file");

        await fs.writeFile(path, newContent, { encoding: "utf-8", mode: 0o644 });
        return "OK";
      } catch (error) {
        throw new Error(`Failed to edit file "${path}": ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    },
  };
}
