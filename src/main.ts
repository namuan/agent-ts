#!/usr/bin/env node
import { Command } from "commander";
import { ChatRuntimeConfig } from "./interfaces/chat";
import { createGetUserMessage } from "./utils/input";
import { tools } from "./tools";
import { useChat } from "./chat";
import { resolveModelConfig } from "./model-client";

function getRuntimeConfig(): ChatRuntimeConfig {
  const program = new Command()
    .option("--base-url <url>", "OpenAI-compatible API base URL")
    .option("--model <model>", "Model name")
    .option("--api-key <key>", "API key");

  program.parse(process.argv);
  const options = program.opts<{
    apiKey?: string;
    baseUrl?: string;
    model?: string;
  }>();

  return {
    model: resolveModelConfig({
      apiKey: options.apiKey,
      baseUrl: options.baseUrl,
      model: options.model,
    }),
  };
}

async function main(): Promise<void> {
  const { runChat } = useChat(
    createGetUserMessage(),
    tools,
    getRuntimeConfig(),
  );
  await runChat();
}

main().catch((error) => {
  console.error(
    "Fatal error:",
    error instanceof Error ? error.message : "Unknown error",
  );
  if (error instanceof Error && error.stack) {
    console.error(error.stack);
  }
  process.exit(1);
});
