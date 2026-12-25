<div align="center">

<img src="dist/logo.svg" width="54" alt="">

# AgentForge

**Connect AI agents on a visual canvas and trace a question from input to answer.**

**[Private cloud](https://agentforge-black.vercel.app/#cloud) · [Generate a workflow](https://agentforge-black.vercel.app/#generate) · [Run the demo](https://agentforge-black.vercel.app/#demo) · [Open workspace](https://agentforge-black.vercel.app/#workspace) · [Browse templates](https://agentforge-black.vercel.app/#library) · [Try PDF chat](https://agentforge-black.vercel.app/#pdf)**

[![Version](https://img.shields.io/badge/version-4.0.0-8b5cf6?style=flat-square)](https://github.com/chandrashekharahirwar/AgentForge)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-f7df1e?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules)
[![Node.js](https://img.shields.io/badge/Node.js-22.13%2B-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Tests](https://github.com/chandrashekharahirwar/AgentForge/actions/workflows/test.yml/badge.svg)](https://github.com/chandrashekharahirwar/AgentForge/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-61d9a9?style=flat-square)](LICENSE)

[![Animated run of the local calculator with 250 × 17 yielding 4,250](docs/demo.gif)](https://agentforge-black.vercel.app/#demo)

[Online trial](#online-trial) · [Quick Start](#quick-start) · [Features](#features) · [Local AI](#local-ai-with-ollama) · [Cloud AI](#live-ai-mode) · [Architecture](#architecture) · [Roadmap](#roadmap)

</div>

---

## What's new

### Private cloud in 4.0

[Open your private library](https://agentforge-black.vercel.app/#cloud) or choose **Cloud** in the workspace. Press **Ctrl/Cmd + K** in the editor to find **Private cloud**. You can keep building locally without an account.

1. Select **Create a new passkey** once. Save it in a password manager that syncs across your devices. Keep a backup. Losing the passkey can mean losing access.
2. Review your current workflow and select **Save to cloud**. Canvas edits continue to save in your browser. Use **Save changes** to update the cloud copy explicitly.
3. On another device, use **Sign in with a passkey** with that same passkey. Choose **Open copy** to create a local project. No workflow runs automatically.
4. **Refresh** checks for newer versions. If a different device has already edited the cloud version, open it or save a separate copy. Removing a cloud copy leaves local projects intact. Signing out also leaves local copies on the device.

Each sign-in method has a separate library. The hosted app offers passkeys. Google and GitHub appear only on deployments with their respective OAuth credentials. Model connections are independent of Cloud sign-in.

**Data and limits.** Each account has a SQLite database in private Vercel Blob storage. The server reads and writes the small database as one file, using its ETag to detect conflicting updates. This design fits a personal portfolio demo with occasional manual saves. Each library holds up to 30 workflows and 1 MiB of workflow JSON, with a 96 KiB maximum per workflow. Provider quotas also apply.

Cloud saves include prompts, default inputs and node settings. Review them before uploading. Credential detection is best effort. The app excludes model connection settings, PDF files, chat history, run logs and stored memory values. Shared links are a separate feature. Anyone with a link can read the data embedded in it.

### Workflow tools

The generator turns a prompt into an editable workflow. Try [Generate](https://agentforge-black.vercel.app/#generate) with this request.

> Compare two ways to cut water use on campus and recommend one.

Choose **Create draft** for a local, rule-based workflow. For AI generation, connect a provider first, then choose **Generate with AI**. Only the task and planning instructions go to the provider. A custom provider may charge for a request. Review the proposed nodes and inputs, open a new copy in the editor and select **Debug** to pause before the first active step.

| Action | What happens |
| --- | --- |
| Generate | The model may propose a Wikipedia search, agents, comparison branches, a merge and text formatting. The app checks the plan and lays out the graph. Failed or incomplete replies leave your current graph untouched. |
| Debug | Inspect the incoming value before each active node. **Next step** executes one node, **Continue** finishes the run and **Stop** cancels it. Completed external calls cannot be undone. |
| Share | Review the link contents. Input values are excluded by default. Recipients can inspect and save an independent copy. Named memory starts empty for each copy. |
| Export | Save an editable JSON graph or a standalone JavaScript or Python runner. |
| Commands | Press **Ctrl/Cmd + K** to search actions or jump to a node. Use the arrow keys and Enter to select. |
| Phone editing | Tap **Nodes** to add a step, tap a node for its settings and drag on the canvas to pan. [Try the phone and tablet layouts](https://agentforge-black.vercel.app/preview.html). |

### Sharing safely

A share link contains the workflow itself as encoded data after the URL fragment. Anyone with the link can read its contents, including instructions, text templates and endpoint settings. Links cannot be revoked. The app filters common credential patterns but cannot detect every secret. Remove personal details and credentials before sharing. Links over 12,000 bytes of JSON require a file export. Review unfamiliar graphs, especially destinations and prompts, before running them.

### Run exported code

Choose **Export** in the editor and download a script. Both formats work with standard libraries and print an array of outputs as JSON.

```sh
node workflow.mjs
python3 workflow.py
```

Use Node.js 22+ or Python 3.9+. Both scripts start with fresh memory and demo responses. To override the input, set `AF_INPUT`. To use a local model, set `AF_OLLAMA_MODEL` to a model installed in Ollama on your machine. Browser credentials and online tool calling are excluded. HTTP and search nodes use saved responses supplied as a JSON object in `AF_FIXTURES`. The export dialog lists their node IDs. For the API explorer sample, use the following command.

```sh
AF_FIXTURES='{"n2":"chandrashekharahirwar/AgentForge"}' node workflow.mjs
```

### Starter workflows

Choose a template in the [gallery](https://agentforge-black.vercel.app/#library) to create a separate, editable workflow.

| Template | What to try |
| --- | --- |
| Coding Assistant | Replace the Python example with a small bug and ask for a minimal fix and two regression tests. |
| Researcher | Set a topic, review the Wikipedia request and ask a model to support its findings with supplied links. |
| Resume Analyzer | Paste a **redacted** résumé and role description. Check the suggested revision against the original facts. |
| Content Writer | Give the audience, date and key details. Compare two headlines and a short draft. |

The editor begins in demo mode. A connected model generates the writing, code and research answers. The Researcher requests permission before sending a query to Wikipedia, including in demo mode. Workflows and recent runs are saved in this browser. Use fictional or public examples when sharing a screen or testing a cloud provider.

## Screenshots

| [Landing page](https://agentforge-black.vercel.app/) | [Visual editor](https://agentforge-black.vercel.app/#workspace) | [Template gallery](https://agentforge-black.vercel.app/#library) |
| --- | --- | --- |
| [![Interactive calculator](docs/home.jpg)](docs/home.jpg) | [![Coding Assistant canvas and settings](docs/editor.jpg)](docs/editor.jpg) | [![Four featured agents](docs/templates.jpg)](docs/templates.jpg) |

## Workspace and PDF chat

**Overview** shows your last workflow. **Workflows** lets you create, search, rename, duplicate, reopen and delete projects. Adding a template or importing JSON creates a separate project. The previous single-workflow format is read automatically. Data lives in this browser, so export important workflows before clearing site data. Named memory is shared across projects. The dashboard summarizes the last 30 runs, including success rate, average duration when available and successful tool calls.

### Try the sample

1. Choose **PDF chat → Try sample PDF**. A three-page field report loads in this tab.
2. Choose **What is the pilot budget?**. Local mode retrieves the original sentence with a page 2 reference. Expand the reference to check it.
3. For generated answers, connect a model **before** opening a PDF. OpenRouter sign-in reloads the page. Once connected, click **Verify AI → Run test** to request a fresh test code without sharing a document.
4. Ask a question, review the selected passages and click **Send to model**. You can also use a locally configured Ollama model.

PDF.js extracts selectable text in the browser. BM25 ranks overlapping passages by keyword relevance. Each question is retrieved independently. Summary requests sample up to four passages across the document, so they can miss details. Use the page numbers to verify each answer. The reader needs selectable text and supports up to 12 MB, 150 pages and 1.5 million extracted characters. It cannot read password-protected or image-only PDFs.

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
| Visual editor | Connect nodes, arrange the graph with one click and navigate with the minimap or keyboard. |
| Node inspector | Configure prompts, models, conditions, transformations, and outputs. |
| Workflow engine | Executes a validated directed acyclic graph, routes active branches, and skips inactive nodes. |
| Execution console | Stream agent output, inspect node-level logs, and revisit previous runs. |
| Multi-agent teams | Combine specialist branches with a Merge node and synthesizing agent. |
| Memory | Recall and store bounded local context by key across successful runs. |
| Search and API tools | Retrieve Wikipedia results, optionally use Brave Search, and call CORS-enabled HTTPS APIs. |
| Playground | Test an individual agent in a streaming chat without running the workflow. |
| Private cloud | Sign in with a passkey, save a workflow and open a copy across devices. |
| Local workspace | Save workflows in browser storage and transfer them as JSON. |
| Flexible execution | Simulated demo, opt-in online AI, local Ollama, or a custom OpenAI-compatible provider. |
| Developer friendly | Built-in test suite, GitHub Actions checks and pinned dependencies. |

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
| HTTP API | Send GET or POST requests to a CORS-enabled public HTTPS endpoint and extract a JSON path. |
| Output | Collects the final result. |

## Quick start

**Requirements:** Node.js 22.13 or later and a modern browser. Running the full test suite also requires Python 3.9+.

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

- **Multi-agent team**: two specialized AI Agents, a Merge node, and a lead synthesizer. Nodes execute in deterministic topological order.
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

Choose **brave** in the Web Search node when running locally. Brave may require a paid plan. HTTP API supports GET/POST, the `{{input}}` placeholder, and optional dotted JSON paths. HTTPS endpoints must allow browser CORS. Requests omit credentials and reject redirects. Confirm external destinations before running a workflow containing these tools. Do not send secrets or sensitive data to external services.

Memory and run history stay in browser storage. Memory is limited to 40 keys, 12 entries per key, 1,800 characters per entry. Workflow exports exclude this data. Clear memory and history separately. The playground conversation is not persisted.

### Canvas controls

Use **Auto arrange** to position each node after its dependencies. Click the minimap to recenter a zoomed graph. Tab to a node and press an arrow key to move it by 10 pixels, or hold Shift to move it by 40 pixels. Use Undo to restore the previous layout.

### Keyboard shortcuts

| Shortcut | Action |
|---|---|
| Ctrl / Cmd + Enter | Run or stop the workflow |
| Ctrl / Cmd + Z | Undo |
| Ctrl / Cmd + Shift + Z | Redo |
| Ctrl / Cmd + K | Search commands and nodes |
| Shift + A | Auto arrange nodes |
| Arrow keys / Shift + arrow keys | Move the focused node by 10 / 40 pixels |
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
> Ollama, Brave and OpenAI-compatible server credentials stay on the local server. The separate OpenRouter connection uses a user-authorized, in-memory key. The included server binds to loopback for local use. Avoid exposing it publicly without authentication, authorization, rate limits, and proper secret management.

## Architecture

The browser runs the editor, graph executor and document search. The hosted editor uses static assets plus a Node.js function for private cloud operations. Local model adapters run on the loopback server.

| Module | Responsibility |
| --- | --- |
| [Cloud panel](dist/cloud.js) · [API](api/cloud.js) · [Database](lib/library.js) | Handle WebAuthn, optional OAuth, per-user SQLite storage and version checks. |
| [Planner](dist/builder.js) · [Studio tools](dist/pro.js) · [Exporter](dist/exporter.js) | Validate generated plans, share graph copies, pause execution and create runnable code. |
| [Launch](dist/launch.js) · [Templates](dist/recipes.js) | Render the public demo and build independent workflow examples. |
| [Dashboard](dist/dashboard.js) · [Workspace](dist/workspace.js) | Save workflows, migrate older data and calculate recent run statistics. |
| [Editor](dist/app.js) · [Layout](dist/layout.js) | Manage the interactive canvas, node inspector, history, playback and undo. |
| [Engine](dist/engine.js) | Validate a directed acyclic graph, run active nodes in topological order and collect outputs. |
| [Online](dist/online.js) · [Tools](dist/tools.js) | Handle the OpenRouter connection, streaming, tool selection, search and HTTP requests. |
| [PDF reader](dist/documents.js) · [Chat](dist/document-ui.js) | Extract text, rank passages, review data sharing and display citations. |
| [Server](server.mjs) · [Providers](providers.mjs) | Connect to Ollama, optional Brave search or an OpenAI-compatible provider on loopback. |
| [Tests](tests/) · [CI](.github/workflows/test.yml) | Check the build and run the test suite on pushes and pull requests. |

### Development checks

```bash
npm run check
npm test
```

The suite runs both code exports with Python 3 and Node. Tests cover plan validation, private input handling, debugger cancellation, the graph engine, layout, four featured workflows, calculator, PDF extraction, tool calls, streaming, cancellation, sign-in state and model adapters. Provider tests use mocks, so running the suite requires no keys or model requests.

### Deployment

Deploy the repository root to Vercel using the Other preset and [vercel.json](vercel.json). The build copies PDF.js and SimpleWebAuthn browser assets and licenses to `dist/`. Vercel serves that directory alongside `/api/cloud`. The online connection uses HTTPS and communicates directly with OpenRouter. No shared model credentials or hosted inference proxy are needed. A Git integration is required for automatic redeployment on push.

For local development, use `npm start` to serve the studio and optional Ollama, Brave and OpenAI-compatible routes. The local server binds to loopback. Never publish server credentials or place them in a workflow.

### Configure a private library on your deployment

1. Connect a **private** Vercel Blob store to the project. Give the server function access via the project's Blob environment variable. Use a separate store and session secret for a separate environment.
2. Set `AGENTFORGE_ORIGIN` to the canonical HTTPS origin without a trailing slash. The default is `https://agentforge-black.vercel.app`. Keep that hostname stable because passkeys are bound to the domain.
3. Set `AGENTFORGE_SESSION_SECRET` as a sensitive server variable with at least 32 random bytes encoded as base64url. Rotating it signs everyone out. Sessions use encrypted, HTTP-only, secure cookies for seven days. Challenges expire after five minutes.
4. Optionally register separate web OAuth applications and set both server variables for each provider. Append the callback path below to the exact origin. Keep client secrets out of source code, screenshots and chat.

| Provider | Callback path | Server variables |
| --- | --- | --- |
| [GitHub](https://github.com/settings/developers) | `/api/cloud?callback=github` | `AF_GITHUB_CLIENT_ID`, `AF_GITHUB_CLIENT_SECRET` |
| [Google](https://console.cloud.google.com/auth/clients) | `/api/cloud?callback=google` | `AF_GOOGLE_CLIENT_ID`, `AF_GOOGLE_CLIENT_SECRET` |

Redeploy after changing the settings. OAuth uses state and PKCE. Google uses an OpenID nonce, and GitHub requires only the public identity. The app discards provider tokens after identity verification. For wider public use, add traffic limits and monitored backups before scaling the service.

The cloud test suite runs a software WebAuthn fixture and real SQLite against an in-memory object store. It also checks origin handling, account isolation, stale edits, storage limits, sign-out and OAuth setup without contacting a live identity provider.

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
- [x] Prompt-based workflow generation and review
- [x] Share links, step debugging and command palette
- [x] Standalone Python and JavaScript exports
- [x] Touch editing and responsive previews
- [x] Passkey accounts and private cloud workflows with version checks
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

Maintained by [Chandrashekhar Ahirwar](https://github.com/chandrashekharahirwar) · AgentForge v4.0.0

</div>
