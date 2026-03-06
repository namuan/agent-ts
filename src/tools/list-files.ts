import * as fs from "fs/promises";
import * as path from "path";
import { ToolInput } from "../interfaces/model";
import { ToolDefinition } from "../interfaces/tool";

export function createListFilesTool(): ToolDefinition {
  async function walkDir(currentDir: string, baseDir: string, files: string[]) {
    const entries = await fs.readdir(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      const relPath = path.relative(baseDir, path.join(currentDir, entry.name));
      if (relPath === "") continue;
      files.push(entry.isDirectory() ? relPath + "/" : relPath);
      if (entry.isDirectory()) await walkDir(path.join(currentDir, entry.name), baseDir, files);
    }
  }

  return {
    name: "list_files",
    description: "List files and directories at a given path. If no path is provided, lists files in the current directory.",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "Optional relative path to list files from. Defaults to current directory if not provided." },
      },
    },
    execute: async function listFiles({ path }: ToolInput): Promise<string> {
      const dir = path || ".";
      const files: string[] = [];
      try {
        await walkDir(dir, dir, files);
        return JSON.stringify(files);
      } catch (error) {
        throw new Error(`Failed to list files in "${dir}": ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    },
  };
}
