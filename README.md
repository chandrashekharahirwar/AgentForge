<div align="center">

# AgentForge

**Build AI workflows visually. Run them locally. Own the source.**

A lightweight, dependency-free workflow studio for connecting AI agents, prompts, logic, transformations, and outputs.

[![Version](https://img.shields.io/badge/version-1.1.0-8b5cf6?style=flat-square)](https://github.com/chandrashekharahirwar/AgentForge)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-f7df1e?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Tests](https://github.com/chandrashekharahirwar/AgentForge/actions/workflows/test.yml/badge.svg)](https://github.com/chandrashekharahirwar/AgentForge/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-61d9a9?style=flat-square)](LICENSE)

[**Open Live Demo — Vercel**](https://agentforge-black.vercel.app/) · [Quick Start](#quick-start) · [Features](#features) · [Local AI](#local-ai-with-ollama) · [Cloud AI](#live-ai-mode) · [Architecture](#architecture) · [Roadmap](#roadmap)

</div>

---

## What is AgentForge?

AgentForge is a local-first, visual tool for building directed AI workflows. Instead of writing integration code from scratch, place nodes on an interactive canvas, connect them, configure their behavior, and execute the resulting pipeline.

The workflow engine supports validation, branching, execution events, and outputs. Try the public **demo mode** without an API key, or run the studio locally with **Ollama** to generate real responses using downloaded models. An optional OpenAI-compatible adapter is also available.

```mermaid
flowchart LR
    A["Input"] --> B["Prompt"]
    B --> C["AI Agent"]
    C --> D{"Condition"}
    D -->|True| E["Transform"]
    D -->|False| F["Output"]
    E --> G["Output"]
    classDef input fill:#183c34,color:#9ff3d1,stroke:#68dbb4
    classDef ai fill:#30254b,color:#e3d2ff,stroke:#a78bfa
    classDef logic fill:#472f20,color:#ffcf9e,stroke:#ffb66e
    classDef output fill:#1b3b46,color:#a2edff,stroke:#6bd4df
    class A input
    class B,C ai
    class D,E logic
    class F,G output
```

## Features

| Capability | Description |
|---|---|
| Visual editor | Move, connect, duplicate, delete, pan, zoom, and fit nodes. |
| Node inspector | Configure prompts, models, conditions, transformations, and outputs. |
| Workflow engine | Executes a validated directed acyclic graph, routes active branches, and skips inactive nodes. |
| Execution console | Inspect output, node-level logs, status, and previous runs. |
| Local workspace | Persist workflows in browser storage; export or import JSON. |
| Flexible execution | Demo mode, local Ollama model discovery and inference, or an OpenAI-compatible provider. |
| Developer friendly | No npm dependencies, built-in test suite, and GitHub Actions checks. |

### Supported nodes

| Node | Purpose |
|---|---|
| Input | Supplies initial text to the workflow. |
| Prompt | Substitutes incoming data into a template using `{{input}}`. |
| AI Agent | Calls Ollama or a configured cloud model in live mode, or emits labeled demo output. |
| Condition | Routes execution to a true or false branch based on text matching. |
| Transform | Applies uppercase, lowercase, trim, or prefix operations. |
| Output | Collects the final result. |

## Quick start

**Requirements:** Node.js 20 or later and a modern browser.

```bash
git clone https://github.com/chandrashekharahirwar/AgentForge.git
cd AgentForge
npm start
```

Open **http://localhost:8787**.

The default Research Assistant template is ready to run. Click **Run workflow** to see the execution results and logs. No model API key is required in demo mode.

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

Ollama lets you run a downloaded text model on your machine. No paid model API key is required for a local model. The public demo is a static preview; real local inference runs from your own computer.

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
> API keys stay in the server process, not in browser storage or source files. The included server binds to loopback for local use; do not expose it publicly without authentication, authorization, rate limits, and proper secret management.

## Architecture

```text
AgentForge/
├── dist/
│   ├── index.html       # Visual workspace
│   ├── style.css        # Responsive dark theme
│   ├── app.js           # Editor, state and API adapter
│   └── engine.js        # Graph validation and execution
├── tests/
│   ├── engine.test.js   # Graph executor tests
│   └── providers.test.js # Model adapter tests
├── .github/workflows/
│   └── test.yml         # Continuous integration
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

The test suite covers demo execution, conditional routing, transformations, live model adapters, invalid ports, duplicate edges, cycles, and missing input or provider errors. Adapter tests verify key-free Ollama inference, model discovery, cloud-model refusal, and OpenAI configuration with mocked HTTP responses.

### Deployment

The `dist/` directory is a buildless static app. It includes a ready-to-use [Vercel configuration](vercel.json): import this repository at [Vercel](https://vercel.com/new), use the Other framework preset, and deploy the `dist/` output directory. The configuration skips dependency installation and the build step. Demo mode works without a backend. The public live demo is deployed on Vercel at the link above. The production deployment is a static snapshot; GitHub auto-deploy requires a linked Vercel Git integration. Ollama requires the local AgentForge server and a downloaded model. Never embed API credentials in frontend code.

## Roadmap

- [x] Visual workflow canvas and node configuration
- [x] Graph executor, conditional paths, logs, and history
- [x] JSON import/export and local persistence
- [x] Optional live model proxy
- [x] Public interactive demo
- [x] Local Ollama integration and installed-model discovery
- [ ] Streaming model outputs and richer traces
- [ ] Custom tool nodes and structured data
- [ ] Multiple workflow projects
- [ ] Authenticated hosted execution

## Contributing

Issues and pull requests are welcome. For a code contribution, fork the repository, create a branch, and run the development checks before opening a pull request.

## License

Released under the [MIT License](LICENSE).

---

<div align="center">

Maintained by [Chandrashekhar Ahirwar](https://github.com/chandrashekharahirwar) · AgentForge v1.1.0

</div>
