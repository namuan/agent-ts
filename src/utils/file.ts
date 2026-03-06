import * as fs from "fs/promises";
import * as path from "path";

export async function createNewFile(
  filePath: string,
  content: string,
): Promise<string> {
  try {
    const dir = path.dirname(filePath);
    if (dir !== ".") await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(filePath, content, { encoding: "utf-8", mode: 0o644 });
    return `Successfully created file ${filePath}`;
  } catch (error) {
    throw new Error(
      `Failed to create file "${filePath}": ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
}
