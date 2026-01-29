export type ServerStatus = "stopped" | "starting" | "running" | "stopping" | "error";

export interface ServerConfig {
  model: string;
  port: number;
  maxModelLen?: number;
  gpuMemoryUtilization?: number;
  extraArgs?: string;
}

export interface ServerState {
  status: ServerStatus;
  endpoint: string | null;
  error: string | null;
  config: ServerConfig | null;
}

export interface GpuInfo {
  name: string;
  memoryUsed: number;
  memoryTotal: number;
  utilization: number;
}

export interface WslStatus {
  installed: boolean;
  distros: string[];
  defaultDistro: string | null;
  hasNvidiaGpu: boolean;
  hasCuda: boolean;
  hasPython: boolean;
  hasVllm: boolean;
}

export interface HfModel {
  id: string;
  author: string;
  name: string;
  downloads: number;
  likes: number;
  pipelineTag: string;
}

export interface DownloadProgress {
  modelId: string;
  progress: number;
  status: "downloading" | "complete" | "error";
  error?: string;
}

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface LogEntry {
  timestamp: number;
  stream: "stdout" | "stderr";
  text: string;
}

// IPC channel names
export const IPC = {
  WSL_STATUS: "wsl:status",
  WSL_CHECK: "wsl:check",
  SETUP_RUN_STEP: "setup:run-step",
  SERVER_START: "server:start",
  SERVER_STOP: "server:stop",
  SERVER_STATE: "server:state",
  SERVER_LOG: "server:log",
  GPU_INFO: "gpu:info",
  MODEL_SEARCH: "model:search",
  MODEL_DOWNLOAD: "model:download",
  MODEL_DOWNLOAD_PROGRESS: "model:download-progress",
  MODEL_LIST_LOCAL: "model:list-local",
} as const;
