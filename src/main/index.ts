import { app, BrowserWindow, ipcMain } from "electron";
import * as path from "path";
import { getFullWslStatus, runInWsl } from "./wsl";
import { startServer, stopServer, getServerState } from "./vllm";
import { runSetupStep, SetupStep } from "./setup";
import { downloadModel, cancelDownload } from "./models";
import { loadSettings, saveSettings } from "./settings";

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 750,
    minWidth: 800,
    minHeight: 600,
    title: "vLLM Windows",
    backgroundColor: "#0a0a0a",
    titleBarStyle: "hidden",
    titleBarOverlay: {
      color: "#0a0a0a",
      symbolColor: "#a0a0a0",
      height: 36,
    },
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, "../renderer/index.html"));
  }
}

// IPC Handlers
ipcMain.handle("wsl:check", async () => {
  return getFullWslStatus();
});

ipcMain.handle("setup:run-step", async (_, step: SetupStep) => {
  return runSetupStep(step);
});

ipcMain.handle("server:start", async (_, config) => {
  // Validate config
  if (!config?.model || typeof config.model !== "string" || !config.model.trim()) {
    throw new Error("Model name is required");
  }
  const port = Number(config.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Port must be between 1 and 65535");
  }
  if (config.gpuMemoryUtilization != null) {
    const gpu = Number(config.gpuMemoryUtilization);
    if (isNaN(gpu) || gpu <= 0 || gpu > 1) {
      throw new Error("GPU memory utilization must be between 0 and 1");
    }
  }
  await startServer({ ...config, port });
  return getServerState();
});

ipcMain.handle("server:stop", async () => {
  await stopServer();
  return getServerState();
});

ipcMain.handle("server:state", () => {
  return getServerState();
});

ipcMain.handle("gpu:info", async () => {
  try {
    const output = await runInWsl(
      "nvidia-smi --query-gpu=name,memory.used,memory.total,utilization.gpu --format=csv,noheader,nounits"
    );
    const parts = output.split(",").map((s) => s.trim());
    return {
      name: parts[0],
      memoryUsed: parseInt(parts[1], 10),
      memoryTotal: parseInt(parts[2], 10),
      utilization: parseInt(parts[3], 10),
    };
  } catch {
    return null;
  }
});

ipcMain.handle("model:search", async (_, query: string) => {
  try {
    const output = await runInWsl(
      `curl -sf "https://huggingface.co/api/models?search=${encodeURIComponent(query)}&filter=text-generation&sort=downloads&direction=-1&limit=20"`
    );
    const models = JSON.parse(output);
    return models.map((m: Record<string, unknown>) => {
      const modelId = String(m.modelId || m.id || "");
      return {
        id: modelId,
        author: modelId.split("/")[0],
        name: modelId.split("/").slice(1).join("/"),
        downloads: m.downloads || 0,
        likes: m.likes || 0,
        pipelineTag: m.pipeline_tag || "",
      };
    });
  } catch {
    return [];
  }
});

ipcMain.handle("model:download", async (_, modelId: string) => {
  downloadModel(modelId);
  return { success: true };
});

ipcMain.handle("model:cancel-download", async (_, modelId: string) => {
  return cancelDownload(modelId);
});

ipcMain.handle("model:list-local", async () => {
  try {
    const output = await runInWsl(
      "ls -d ~/.cache/huggingface/hub/models--* 2>/dev/null | xargs -I{} basename {} | sed 's/^models--//' | sed 's/--/\\//g'"
    );
    return output.split("\n").filter(Boolean);
  } catch {
    return [];
  }
});

ipcMain.handle("settings:get", () => {
  return loadSettings();
});

ipcMain.handle("settings:set", (_, settings) => {
  return saveSettings(settings);
});

app.whenReady().then(createWindow);
app.on("window-all-closed", () => app.quit());
