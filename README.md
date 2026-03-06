# agent-ts

A CLI coding agent that uses an OpenAI-compatible chat completions API to help with coding tasks. Built with TypeScript, featuring streaming responses and file manipulation tools.

## Features

- **OpenAI-Compatible**: Works with any API that implements the OpenAI chat completions endpoint (OpenAI, Azure OpenAI, local models via Ollama, LM Studio, etc.)
- **Streaming Output**: Real-time token streaming for responsive interaction
- **File Tools**: Built-in tools for reading, editing, and listing files
- **Extensible**: Easy to add custom tools
- **Type-Safe**: Full TypeScript support with proper interfaces
- **Configurable**: Multiple ways to configure API endpoint, model, and API key

## Installation

```bash
# Clone the repository
git clone <repository-url>
cd agent-ts

# Install dependencies
npm install

# Build the project
npm run build

# Link globally (optional)
npm link
```

## Usage

### Basic Usage

```bash
# Start the chat interface
agent-ts

# Or using npm script
npm start
```

### Configuration Options

You can configure the agent in several ways:

#### 1. Command-line arguments

```bash
agent-ts --base-url http://localhost:2276/v1 --model gpt-4o-mini --api-key your-api-key
```

#### 2. Environment variables

```bash
export LLM_BASE_URL=http://localhost:2276/v1
export LLM_MODEL=gpt-4o-mini
export LLM_API_KEY=your-api-key
agent-ts
```

Or inline:

```bash
LLM_BASE_URL=http://localhost:2276/v1 agent-ts
```

#### 3. Supported environment variables

- `LLM_BASE_URL` or `BASE_URL`: API base URL (default: `http://127.0.0.1:2276/v1`)
- `LLM_MODEL` or `MODEL`: Model name (default: `unsloth/Qwen3.5-2B-GGUF:UD-Q8_K_XL`)
- `LLM_API_KEY` or `API_KEY` or `APP_KEY` or `OPENAI_API_KEY`: API key (optional for local models)

## Built-in Tools

The agent comes with three built-in tools:

### `read_file`
Read the contents of a file.

```json
{
  "path": "relative/path/to/file"
}
```

### `edit_file`
Edit a file by replacing text. If the file doesn't exist, it will be created when `old_str` is empty.

```json
{
  "path": "relative/path/to/file",
  "old_str": "text to find and replace",
  "new_str": "replacement text"
}
```

### `list_files`
List files and directories in a given path. If no path is provided, lists the current directory.

```json
{
  "path": "optional/relative/path"
}
```

## API Compatibility

The agent works with any OpenAI-compatible API, including:

- **OpenAI**: `https://api.openai.com/v1`
- **Azure OpenAI**: `https://<resource>.openai.azure.com/openai/deployments/<deployment>`
- **Local Models**:
  - **Ollama**: `http://localhost:11434/v1`
  - **LM Studio**: `http://localhost:1234/v1`
  - **LocalAI**: `http://localhost:8080/v1`
  - **vLLM**: `http://localhost:8000/v1`
  - **Text Generation Inference**: `http://localhost:8080/v1`

## Development

```bash
# Watch mode for development
npm run build -- --watch

# Or use ts-node directly
npx ts-node src/main.ts

# Run with debug logging
DEBUG=* agent-ts
```

### Project Structure

```
agent-ts/
├── src/
│   ├── main.ts           # CLI entry point
│   ├── model-client.ts   # API client with streaming support
│   ├── chat.ts           # Chat loop and tool execution
│   ├── interfaces/       # TypeScript interfaces
│   ├── tools/            # Built-in tools
│   └── utils/            # Utility functions
├── dist/                 # Compiled JavaScript (generated)
├── package.json
├── tsconfig.json
└── .gitignore
```

### Adding Custom Tools

Create a new file in `src/tools/` that exports a `ToolDefinition`:

```typescript
import { ToolDefinition, ToolInput } from "../interfaces/model";

export function createMyTool(): ToolDefinition {
  return {
    name: "my_tool",
    description: "What this tool does",
    parameters: {
      type: "object",
      properties: {
        param1: { type: "string", description: "First parameter" },
      },
      required: ["param1"],
    },
    execute: async (input: ToolInput): Promise<string> => {
      // Your tool logic here
      return "Result";
    },
  };
}
```

Then register it in `src/tools/index.ts`:

```typescript
import { createMyTool } from "./my-tool";

export const tools = [
  createListFilesTool(),
  createReadFileTool(),
  createEditFileTool(),
  createMyTool(), // Add your tool
];
```

## Error Handling

The agent provides detailed error messages including:

- HTTP status codes from the API
- Response body from the server
- Stack traces for debugging

Errors are logged to stderr and the chat session ends gracefully.

## Streaming

Streaming is enabled by default (`DEFAULT_STREAM = true` in `src/model-client.ts`). The agent:

- Sends `stream: true` in the request
- Processes Server-Sent Events (SSE) in real-time
- Displays content as it arrives
- Properly handles tool calls that arrive in chunks
- Accumulates the full message for conversation history

To disable streaming (not recommended), change `DEFAULT_STREAM` to `false` in `src/model-client.ts` and rebuild.

## Requirements

- Node.js 18+
- npm or yarn

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.