import { ChildProcess } from "child_process";
import { BrowserWindow } from "electron";
import { spawnInWsl, runInWsl } from "./wsl";
import { ServerConfig, ServerState, LogEntry } from "../shared/types";

let vllmProcess: ChildProcess | null = null;
let healthInterval: ReturnType<typeof setInterval> | null = null;
let startupTimeout: ReturnType<typeof setTimeout> | null = null;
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

function clearTimers() {
  if (healthInterval) {
    clearInterval(healthInterval);
    healthInterval = null;
  }
  if (startupTimeout) {
    clearTimeout(startupTimeout);
    startupTimeout = null;
  }
}

function startHealthCheck(endpoint: string) {
  healthInterval = setInterval(async () => {
    try {
      const result = await runInWsl(`curl -sf ${endpoint}/health`, undefined, 5000);
      // Server is alive
      if (result === undefined && currentState.status === "running") {
        // health check returned nothing but no error — OK
      }
    } catch {
      if (currentState.status === "running") {
        setState({
          status: "error",
          error: "Server health check failed — process may have crashed",
        });
        cleanup();
      }
    }
  }, 15000);
}

function cleanup() {
  clearTimers();
  vllmProcess = null;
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

  // Startup timeout: if server doesn't start within 120s, error out
  startupTimeout = setTimeout(() => {
    if (currentState.status === "starting") {
      setState({
        status: "error",
        endpoint: null,
        error: "Server startup timed out after 120 seconds",
      });
      stopServer();
    }
  }, 120000);

  function onStartupDetected() {
    if (startupTimeout) {
      clearTimeout(startupTimeout);
      startupTimeout = null;
    }
    const endpoint = `http://localhost:${config.port}`;
    setState({ status: "running", endpoint });
    startHealthCheck(endpoint);
  }

  vllmProcess.stdout?.on("data", (data: Buffer) => {
    const text = data.toString();
    sendLog("stdout", text);
    if (
      currentState.status === "starting" &&
      (text.includes("Uvicorn running on") || text.includes("Application startup complete"))
    ) {
      onStartupDetected();
    }
  });

  vllmProcess.stderr?.on("data", (data: Buffer) => {
    const text = data.toString();
    sendLog("stderr", text);
    if (
      currentState.status === "starting" &&
      (text.includes("Uvicorn running on") || text.includes("Application startup complete"))
    ) {
      onStartupDetected();
    }
  });

  vllmProcess.on("exit", (code) => {
    cleanup();
    if (currentState.status === "stopping") {
      setState({ status: "stopped", endpoint: null });
    } else if (currentState.status !== "error") {
      setState({
        status: "error",
        endpoint: null,
        error: `Process exited with code ${code}`,
      });
    }
  });

  vllmProcess.on("error", (err) => {
    cleanup();
    setState({ status: "error", endpoint: null, error: err.message });
  });
}

export async function stopServer(): Promise<void> {
  if (!vllmProcess) return;
  setState({ status: "stopping" });
  clearTimers();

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
