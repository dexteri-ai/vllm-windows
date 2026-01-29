import { contextBridge, ipcRenderer } from "electron";

const api = {
  // WSL
  checkWsl: () => ipcRenderer.invoke("wsl:check"),
  
  // Setup
  runSetupStep: (step: string) => ipcRenderer.invoke("setup:run-step", step),
  
  // Server
  startServer: (config: unknown) => ipcRenderer.invoke("server:start", config),
  stopServer: () => ipcRenderer.invoke("server:stop"),
  onServerState: (cb: (state: unknown) => void) => {
    const handler = (_: unknown, state: unknown) => cb(state);
    ipcRenderer.on("server:state", handler);
    return () => ipcRenderer.removeListener("server:state", handler);
  },
  onServerLog: (cb: (entry: unknown) => void) => {
    const handler = (_: unknown, entry: unknown) => cb(entry);
    ipcRenderer.on("server:log", handler);
    return () => ipcRenderer.removeListener("server:log", handler);
  },
  
  // GPU
  getGpuInfo: () => ipcRenderer.invoke("gpu:info"),
  
  // Models
  searchModels: (query: string) => ipcRenderer.invoke("model:search", query),
  downloadModel: (modelId: string) => ipcRenderer.invoke("model:download", modelId),
  cancelDownload: (modelId: string) => ipcRenderer.invoke("model:cancel-download", modelId),
  onDownloadProgress: (cb: (progress: unknown) => void) => {
    const handler = (_: unknown, progress: unknown) => cb(progress);
    ipcRenderer.on("model:download-progress", handler);
    return () => ipcRenderer.removeListener("model:download-progress", handler);
  },
  listLocalModels: () => ipcRenderer.invoke("model:list-local"),

  // Settings
  getSettings: () => ipcRenderer.invoke("settings:get"),
  setSettings: (settings: unknown) => ipcRenderer.invoke("settings:set", settings),
};

contextBridge.exposeInMainWorld("api", api);

export type Api = typeof api;
