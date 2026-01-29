import { BrowserWindow } from "electron";
import { spawnInWsl } from "./wsl";
import { DownloadProgress } from "../shared/types";

const activeDownloads = new Map<string, ReturnType<typeof spawnInWsl>>();

function broadcast(channel: string, data: unknown) {
  BrowserWindow.getAllWindows().forEach((win) => {
    win.webContents.send(channel, data);
  });
}

function sendProgress(progress: DownloadProgress) {
  broadcast("model:download-progress", progress);
}

export function downloadModel(modelId: string): void {
  if (activeDownloads.has(modelId)) return;

  sendProgress({ modelId, progress: 0, status: "downloading" });

  // Python script that reports progress via stdout JSON lines
  const script = `
import json, sys
from huggingface_hub import snapshot_download
from huggingface_hub.utils import tqdm as hf_tqdm

def progress_callback(progress):
    try:
        print(json.dumps({"progress": progress}), flush=True)
    except Exception:
        pass

try:
    snapshot_download("${modelId}")
    print(json.dumps({"done": True}), flush=True)
except Exception as e:
    print(json.dumps({"error": str(e)}), flush=True)
`.replace(/\n/g, "\\n");

  const proc = spawnInWsl(`python3 -c "${script}"`);
  activeDownloads.set(modelId, proc);

  let lastProgress = 0;

  proc.stdout?.on("data", (data: Buffer) => {
    const lines = data.toString().split("\n").filter(Boolean);
    for (const line of lines) {
      try {
        const parsed = JSON.parse(line);
        if (parsed.done) {
          sendProgress({ modelId, progress: 1, status: "complete" });
        } else if (parsed.error) {
          sendProgress({ modelId, progress: lastProgress, status: "error", error: parsed.error });
        } else if (parsed.progress !== undefined) {
          lastProgress = parsed.progress;
          sendProgress({ modelId, progress: parsed.progress, status: "downloading" });
        }
      } catch {
        // Not JSON — could be pip output, ignore
      }
    }
  });

  proc.stderr?.on("data", (data: Buffer) => {
    // huggingface_hub prints progress bars to stderr; parse percentage if possible
    const text = data.toString();
    const match = text.match(/(\d+)%/);
    if (match) {
      const pct = parseInt(match[1], 10) / 100;
      if (pct > lastProgress) {
        lastProgress = pct;
        sendProgress({ modelId, progress: pct, status: "downloading" });
      }
    }
  });

  proc.on("exit", (code) => {
    activeDownloads.delete(modelId);
    if (code !== 0 && lastProgress < 1) {
      sendProgress({
        modelId,
        progress: lastProgress,
        status: "error",
        error: `Download process exited with code ${code}`,
      });
    }
  });

  proc.on("error", (err) => {
    activeDownloads.delete(modelId);
    sendProgress({ modelId, progress: 0, status: "error", error: err.message });
  });
}

export function cancelDownload(modelId: string): boolean {
  const proc = activeDownloads.get(modelId);
  if (proc) {
    proc.kill();
    activeDownloads.delete(modelId);
    sendProgress({ modelId, progress: 0, status: "error", error: "Download cancelled" });
    return true;
  }
  return false;
}
