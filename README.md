# vLLM Windows

A desktop app for running [vLLM](https://github.com/vllm-project/vllm) on Windows through WSL2. Provides a GUI for model management, server control, GPU monitoring, and an OpenAI-compatible chat interface.

## Features

- **Setup Wizard** — validates WSL2, NVIDIA GPU, Python, and vLLM prerequisites
- **Server Control** — start/stop vLLM with configurable port, GPU memory, and model length
- **Model Browser** — search and download models from HuggingFace
- **Chat** — streaming chat UI using the OpenAI-compatible `/v1/chat/completions` endpoint
- **GPU Monitor** — real-time VRAM and utilization tracking
- **Log Viewer** — live server stdout/stderr output

## Prerequisites

- Windows 10/11 with WSL2 enabled
- NVIDIA GPU with latest Windows drivers
- Ubuntu (or compatible distro) installed in WSL2
- Python 3 and vLLM installed in WSL (the setup wizard can install these)

## Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run package
```

## Tech Stack

- Electron 40
- React 19 + TypeScript
- Vite 7 + Tailwind CSS 4
- Lucide React icons
