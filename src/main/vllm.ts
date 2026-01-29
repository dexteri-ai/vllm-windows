import { ChildProcess } from "child_process";
import { BrowserWindow } from "electron";
import { spawnInWsl, runInWsl } from "./wsl";
import { ServerConfig, ServerState, LogEntry } from "../shared/types";

let vllmProcess: ChildProcess | null = null;
let currentState: ServerState = {
  status: "stopped",
  endpoint: null,
  error: null,
  config: null,
};

function broadcast(channel: string, data: unknown) {
  BrowserWindow.getAllWindows().forEach((win) => {
    win.webContents.send(channel, data);
  });
}

function setState(patch: Partial<ServerState>) {
  currentState = { ...currentState, ...patch };
  broadcast("server:state", currentState);
}

function sendLog(stream: "stdout" | "stderr", text: string) {
  const entry: LogEntry = { timestamp: Date.now(), stream, text };
  broadcast("server:log", entry);
}

export function getServerState(): ServerState {
  return currentState;
}

export async function startServer(config: ServerConfig): Promise<void> {
  if (vllmProcess) {
    throw new Error("Server is already running");
  }

  setState({ status: "starting", config, error: null });

  const args = [
    `python3 -m vllm.entrypoints.openai.api_server`,
    `--model ${config.model}`,
    `--port ${config.port}`,
    config.maxModelLen ? `--max-model-len ${config.maxModelLen}` : "",
    config.gpuMemoryUtilization ? `--gpu-memory-utilization ${config.gpuMemoryUtilization}` : "",
    config.extraArgs || "",
  ]
    .filter(Boolean)
    .join(" ");

  vllmProcess = spawnInWsl(args);

  vllmProcess.stdout?.on("data", (data: Buffer) => {
    const text = data.toString();
    sendLog("stdout", text);
    if (text.includes("Uvicorn running on") || text.includes("Application startup complete")) {
      setState({ status: "running", endpoint: `http://localhost:${config.port}` });
    }
  });

  vllmProcess.stderr?.on("data", (data: Buffer) => {
    const text = data.toString();
    sendLog("stderr", text);
    if (text.includes("Uvicorn running on") || text.includes("Application startup complete")) {
      setState({ status: "running", endpoint: `http://localhost:${config.port}` });
    }
  });

  vllmProcess.on("exit", (code) => {
    vllmProcess = null;
    if (currentState.status === "stopping") {
      setState({ status: "stopped", endpoint: null });
    } else {
      setState({
        status: "error",
        endpoint: null,
        error: `Process exited with code ${code}`,
      });
    }
  });

  vllmProcess.on("error", (err) => {
    vllmProcess = null;
    setState({ status: "error", endpoint: null, error: err.message });
  });
}

export async function stopServer(): Promise<void> {
  if (!vllmProcess) return;
  setState({ status: "stopping" });
  
  // Kill the vLLM process inside WSL
  try {
    await runInWsl("pkill -f 'vllm.entrypoints'");
  } catch {
    // Process may already be dead
  }
  
  vllmProcess.kill();
  vllmProcess = null;
  setState({ status: "stopped", endpoint: null, config: null });
}
