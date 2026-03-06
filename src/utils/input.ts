import * as readline from "readline";
import { stdin as input, stdout as output } from "process";
import { GetUserMessage } from "../interfaces/chat";

export function createGetUserMessage(): GetUserMessage {
  const rl = readline.createInterface({ input, output });
  return function getUserMessage(): Promise<string | null> {
    return new Promise((resolve) => rl.question("", resolve));
  };
}
