<div align="center">

# AgentForge

**Connect AI agents on a visual canvas and trace a question from input to answer.**

**[Run the demo](https://agentforge-black.vercel.app/#demo) · [Open workspace](https://agentforge-black.vercel.app/#workspace) · [Browse templates](https://agentforge-black.vercel.app/#library) · [Try PDF chat](https://agentforge-black.vercel.app/#pdf)**

[![Version](https://img.shields.io/badge/version-3.2.0-8b5cf6?style=flat-square)](https://github.com/chandrashekharahirwar/AgentForge)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-f7df1e?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules)
[![Node.js](https://img.shields.io/badge/Node.js-22.13%2B-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Tests](https://github.com/chandrashekharahirwar/AgentForge/actions/workflows/test.yml/badge.svg)](https://github.com/chandrashekharahirwar/AgentForge/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-61d9a9?style=flat-square)](LICENSE)

[Online trial](#online-trial) · [Quick Start](#quick-start) · [Features](#features) · [Local AI](#local-ai-with-ollama) · [Cloud AI](#live-ai-mode) · [Architecture](#architecture) · [Roadmap](#roadmap)

</div>

---

## What's new

**AgentForge 3.2** ships with a hands-on calculator demo and four new agent templates. [Change the numbers and run the demo](https://agentforge-black.vercel.app/#demo) to watch a local calculation cross three nodes. The demo runs in your browser without a model account.

Open a template to create a separate, editable workflow.

| Template | What to try |
| --- | --- |
| Coding Assistant | Replace the Python example with a small bug and ask for a minimal fix and two regression tests. |
| Researcher | Set a topic, review the Wikipedia request and ask a model to support its findings with supplied links. |
| Resume Analyzer | Paste a **redacted** résumé and role description. Check the suggested revision against the original facts. |
| Content Writer | Give the audience, date and key details. Compare two headlines and a short draft. |

The editor begins in demo mode. A connected model generates the writing, code and research answers. The Researcher requests permission before sending a query to Wikipedia, including in demo mode. Workflows and recent runs are saved in this browser. Use fictional or public examples when sharing a screen or testing a cloud provider.

## Workspace and PDF chat

**Overview** opens your last workflow. **Workflows** lets you create, search, rename, duplicate, reopen and delete projects. Adding a template or importing JSON creates a separate project. The previous single-workflow format is read automatically. Data lives in this browser, so export important workflows before clearing site data. Named memory is shared across projects. The dashboard summarizes the last 30 runs, including success rate, average duration when available and successful tool calls.

### Try the sample

1. Choose **PDF chat → Try sample PDF**. A three-page field report loads in this tab.
2. Choose **What is the pilot budget?**. Local mode retrieves the original sentence with a page 2 reference. Expand the reference to check it.
3. For generated answers, connect a model **before** opening a PDF. OpenRouter sign-in reloads the page. Once connected, click **Verify AI → Run test** to request a fresh test code without sharing a document.
4. Ask a question, review the selected passages and click **Send to model**. You can also use a locally configured Ollama model.

PDF.js extracts selectable text in the browser. BM25 ranks overlapping passages by keyword relevance. Each question is retrieved independently. Summary requests sample up to four passages across the document, so they can miss details. The source list shows the supplied evidence, not a guarantee of answer accuracy. No OCR, password-protected files or image-only PDFs. Limits are 12 MB, 150 pages and 1.5 million extracted characters.

The PDF and chat stay in memory until removal or reload. Demo mode shows local excerpts. With AI enabled, the selected provider receives only your approved question and retrieved passages alongside the answer instructions. Avoid confidential documents with cloud providers. PDF chat disables automatic tools.

## Online trial

1. Open the [workspace](https://agentforge-black.vercel.app/#workspace). Select **Open editor** for Tool assistant or choose **Templates → Tool assistant** to start a fresh copy.
2. To try the local demonstration, click **Run workflow**. For model-driven responses, choose **Try online AI → Connect OpenRouter**, sign in, and review the temporary key permissions on OpenRouter. You return to the editor after approval.
3. Click **Run workflow**. The sample asks the model to calculate 137 × 29 and check the time in Bhopal. Expand each tool result or open **Logs** to see what actually ran.
4. To try your own prompt, open **Playground**. Select the AI Agent node in the editor to change its tool permissions.

```mermaid
flowchart LR
    A[Input] --> B[AI Agent]
    B -->|Tool request| C{Allowed?}
    C -->|Yes| D[Calculator / Clock / Wikipedia]
    D -->|Result| B
    C -->|No| E[Stop]
    B -->|Final answer| F[Output]
```

The model chooses the tools for each question. A single agent invocation allows up to three tool calls across at most four model rounds. Tool sets are **off**, **math + clock**, and **math + clock + Wikipedia**. Math supports two operands and one basic operation at a time. The clock uses IANA time zones. Wikipedia requires an extra confirmation and receives the search topic. No automatic tool can run code, make arbitrary HTTP requests, or write to external services.

> [!IMPORTANT]
> The online option connects your own [OpenRouter account using OAuth PKCE](https://openrouter.ai/docs/guides/overview/auth/oauth). AgentForge requests a one-hour key expiry that you can review on OpenRouter. It keeps the returned key in page memory and sends it only to OpenRouter. The temporary sign-in verifier is stored in session storage until the callback. Reload or disconnect to forget the key in this tab. Revoke issued keys in [OpenRouter settings](https://openrouter.ai/keys).

The client requests only [OpenRouter Free](https://openrouter.ai/docs/guides/routing/routers/free-router), with zero price caps for prompts, completions and per-request fees. The router can select different free providers between requests. Provider availability, tool support and free account quotas vary. There is no automatic fallback to paid models. Each agent is limited to 24,000 prompt characters, 4,000 instruction characters and a 90-second timeout. Online workflows accept up to six agents.

Use public information for online runs. OpenRouter and the selected model provider receive agent instructions, input and tool results, including any recalled context. Providers may retain this data. Enabling the optional Wikipedia tool sends queries to Wikipedia after confirmation. Switching modes clears Playground history.

**Without signing in**, the sample still runs calculator and India-time tools on your device, using simple input rules. Demo results are labeled and do not call an AI model.

## Features

| Capability | Description |
|---|---|
| Visual editor | Move, connect, duplicate, delete, pan, zoom, and fit nodes. |
| Node inspector | Configure prompts, models, conditions, transformations, and outputs. |
| Workflow engine | Executes a validated directed acyclic graph, routes active branches, and skips inactive nodes. |
| Execution console | Stream agent output, inspect node-level logs, and revisit previous runs. |
| Multi-agent teams | Combine specialist branches with a Merge node and synthesizing agent. |
| Memory | Recall and store bounded local context by key across successful runs. |
| Search and API tools | Retrieve Wikipedia results, optionally use Brave Search, and call CORS-enabled HTTPS APIs. |
| Playground | Test an individual agent in a streaming chat without running the workflow. |
| Local workspace | Persist workflows in browser storage; export or import JSON. |
| Flexible execution | Simulated demo, opt-in online AI, local Ollama, or a custom OpenAI-compatible provider. |
| Developer friendly | Built-in test suite, GitHub Actions checks and a single direct package dependency. |

### Supported nodes

| Node | Purpose |
|---|---|
| Input | Supplies initial text to the workflow. |
| Prompt | Substitutes incoming data into a template using `{{input}}`. |
| AI Agent | Streams model output and supports tool selection in OpenRouter mode. Demo mode emits labeled simulated output. |
| Condition | Routes execution to a true or false branch based on text matching. |
| Transform | Applies uppercase, lowercase, trim, or prefix operations. |
| Memory | Recall, append, or recall and append named context. |
| Merge | Combine active branches as labeled text, plain text, or JSON. |
| Web Search | Retrieve up to five results from Wikipedia or optional Brave Search. |
| HTTP API | GET or POST to a CORS-enabled public HTTPS endpoint; optionally extract a JSON path. |
| Output | Collects the final result. |

## Quick start

**Requirements:** Node.js 22.13 or later and a modern browser.

```bash
git clone https://github.com/chandrashekharahirwar/AgentForge.git
cd AgentForge
npm install
npm run build
npm start
```

Open **http://localhost:8787**.

Choose **Open workspace → Open editor**, then click **Run workflow** to see the execution results and logs. No model API key is required in demo mode.

### Workflow examples

Open **Templates** to try these workflows.

- **Multi-agent team**: two specialized AI Agents, a Merge node, and a lead synthesizer. Nodes execute in deterministic topological order rather than parallel.
- **Memory assistant**: recall context from earlier runs and save a response. The Memory manager lets you inspect and erase saved keys.
- **Web research**: retrieve key-free Wikipedia search results and pass them to an agent.
- **API explorer**: query the public GitHub repository API directly and extract its full name.

Use **Playground** to test a single AI Agent. Demo mode uses local tool rules or labeled simulated output. On the local server, Ollama and OpenAI-compatible chat responses stream through an NDJSON proxy. Remote custom JSON endpoints remain supported, without token streaming.

### Search and API tools

Wikipedia search uses the public MediaWiki API without an API key. Optional full-web Brave Search uses a server-side key:

```bash
export BRAVE_SEARCH_API_KEY="your-key"
npm start
```

Choose **brave** in the Web Search node when running locally. Brave may require a paid plan. HTTP API supports GET/POST, the `{{input}}` placeholder, and optional dotted JSON paths. HTTPS endpoints must allow browser CORS; requests omit credentials and reject redirects. Confirm external destinations before running a workflow containing these tools. Do not send secrets or sensitive data to external services.

Memory and run history stay in browser storage; memory is limited to 40 keys, 12 entries per key, 1,800 characters per entry. Data is not included in workflow exports; clear memory and history separately. The playground conversation is not persisted.

### Canvas controls

Use **Auto arrange** to position each node after its dependencies. Click the minimap to recenter a zoomed graph. Tab to a node and press an arrow key to move it by 10 pixels, or hold Shift to move it by 40 pixels. Use Undo to restore the previous layout.

### Keyboard shortcuts

| Shortcut | Action |
|---|---|
| Ctrl / Cmd + Enter | Run or stop the workflow |
| Ctrl / Cmd + Z | Undo |
| Ctrl / Cmd + Shift + Z | Redo |
| Delete | Remove selected node |
| Space + drag | Pan the canvas |
| / | Search the node library |
| Esc | Cancel a connection or close a dialog |

## Local AI with Ollama

Ollama lets you run a downloaded text model on your machine. No paid model API key is required for a local model. Local Ollama runs on your own computer. OpenRouter is a separate, optional provider. Automatic tool calling is currently available in OpenRouter mode.

1. Install [Ollama](https://ollama.com/download) for your operating system.
2. Download a lightweight model (internet access and sufficient disk space are required):

```bash
ollama pull llama3.2:1b
```

3. Start Ollama if it is not already running:

```bash
ollama serve
```

4. In another terminal, start AgentForge:

```bash
npm start
```

5. Open **http://localhost:8787**, then click the settings gear.
6. Select **ollama** execution mode and click **Discover installed models**.
7. Choose a downloaded model, save settings, and run the workflow.

Each AI Agent node can override the default Ollama model. The AgentForge server calls Ollama on loopback using its [chat API](https://docs.ollama.com/api/chat) and [model listing API](https://docs.ollama.com/api/tags). It does not fall back to a paid provider on failure.

> [!NOTE]
> Model speed and quality depend on the selected model and your computer's available CPU/GPU memory. Use downloaded local models, not Ollama Cloud models. The local model server is not exposed by the public demo.

## Live AI mode

The local server includes an optional OpenAI-compatible Chat Completions proxy. Live model requests may incur provider charges.

```bash
export OPENAI_API_KEY="your-key"

# Optional: configure an OpenAI-compatible provider URL
# export OPENAI_BASE_URL="https://api.openai.com/v1"

npm start
```

On Windows PowerShell:

```powershell
$env:OPENAI_API_KEY = "your-key"
npm start
```

1. Open the local studio.
2. Click the settings gear and select **live** execution mode.
3. Keep the local model endpoint set to `http://localhost:8787/api/chat`.
4. Configure the AI Agent node with a model supported by your provider.
5. Run the workflow.

> [!IMPORTANT]
> Ollama, Brave and OpenAI-compatible server credentials stay on the local server. The separate OpenRouter connection uses a user-authorized, in-memory key. The included server binds to loopback for local use; do not expose it publicly without authentication, authorization, rate limits, and proper secret management.

## Architecture

```text
AgentForge/
├── dist/
│   ├── index.html       # Visual workspace
│   ├── dashboard.js     # Overview, workflow cards and analytics
│   ├── dashboard.css    # Workspace, light and dark themes
│   ├── document-ui.js   # PDF reader, evidence and chat
│   ├── documents.js     # Extraction and lexical retrieval
│   ├── workspace.js     # Local workflow library and migration
│   ├── style.css        # Responsive dark theme
│   ├── launch.js        # Interactive landing page and local demo
│   ├── launch.css       # Responsive showcase and canvas motion
│   ├── logo.svg         # App mark
│   ├── recipes.js       # Featured agent workflows
│   ├── layout.js        # Graph layout
│   ├── app.js           # Editor, state and API adapter
│   ├── online.js        # OAuth, streaming and tool loop
│   ├── engine.js        # Graph validation and execution
│   └── tools.js         # Wikipedia search and CORS HTTP tools
├── tests/
│   ├── showcase.test.js # Demo, template and layout tests
│   ├── workspace.test.js # PDF and workflow library tests
│   ├── engine.test.js   # Graph executor tests
│   ├── providers.test.js # Model adapter tests
│   ├── online.test.js    # Tool policy and streaming protocol
│   └── v2.test.js        # Memory, tools, merge and streaming
├── .github/workflows/
│   └── test.yml         # Continuous integration
├── scripts-build.mjs    # Copy PDF.js and its license into dist
├── server.mjs           # Local static server and model proxy
├── providers.mjs        # Ollama and OpenAI-compatible adapters
├── package.json
├── LICENSE
└── README.md
```

The execution engine is independent of the UI. Workflows are represented as serializable JSON containing node IDs, types, positions, configuration, and edges. The engine validates ports and rejects cycles, then evaluates nodes in topological order. Multiple active incoming values are joined as text.

### Development checks

```bash
npm run check
npm test
```

The test suite covers the four new templates, demo arithmetic and layout. It uses mock providers and needs no tokens or external network. It covers the online agent loop, OAuth state checks, free routing, tool allowlist, cancellation, streaming, demo execution, conditional routing, transformations, live model adapters, invalid ports, duplicate edges, cycles, and missing input or provider errors. Adapter tests verify key-free Ollama inference, model discovery, cloud-model refusal, and OpenAI configuration with mocked HTTP responses.

### Deployment

Deploy the repository root to Vercel using the Other preset and [vercel.json](vercel.json). The build copies the pinned PDF.js browser library, worker and license to `dist/`, which Vercel serves as a static site. The online connection uses HTTPS and communicates directly with OpenRouter. No shared model credentials or hosted inference proxy are needed. A Git integration is required for automatic redeployment on push.

For local development, use `npm start` to serve the studio and optional Ollama, Brave and OpenAI-compatible routes. The local server binds to loopback. Never publish server credentials or place them in a workflow.

## Roadmap

- [x] Visual workflow canvas and node configuration
- [x] Graph executor, conditional paths, logs, and history
- [x] JSON import/export and local persistence
- [x] Optional live model proxy
- [x] Public interactive demo with editable calculator inputs
- [x] Coding, research, résumé and writing templates
- [x] Automatic graph layout, keyboard movement and interactive minimap
- [x] Local Ollama integration and installed-model discovery
- [x] Streaming model outputs
- [x] Memory, merge, web search and HTTP API nodes
- [x] Multi-agent templates and playground
- [x] Online trial with streaming model responses
- [x] Model-selected calculator, clock and optional Wikipedia tools with visible results
- [ ] Authenticated custom tools
- [x] Multiple workflow projects, dashboard analytics and theme switch
- [x] PDF chat with local retrieval, page references and opt-in model answers
- [ ] Authenticated hosted execution

## Contributing

Issues and pull requests are welcome. For a code contribution, fork the repository, create a branch, and run the development checks before opening a pull request.

## License

Released under the [MIT License](LICENSE).

---

<div align="center">

Maintained by [Chandrashekhar Ahirwar](https://github.com/chandrashekharahirwar) · AgentForge v3.2.0

</div>
