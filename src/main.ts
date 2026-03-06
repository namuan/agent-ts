import { createGetUserMessage } from "./utils/input";
import { tools } from "./tools";
import { useChat } from "./chat";

async function main(): Promise<void> {
  const { runChat } = useChat(createGetUserMessage(), tools);
  await runChat();
}

main().catch((error) => {
  console.error(
    "Fatal error:",
    error instanceof Error ? error.message : "Unknown error",
  );
  process.exit(1);
});
