import { useState, useEffect } from "react";
import { Play, Square, Copy, Check } from "lucide-react";
import { useServerState } from "../hooks/useIpc";
import GpuStatus from "./GpuStatus";

export default function ServerPanel() {
  const serverState = useServerState();
  const [model, setModel] = useState("");
  const [port, setPort] = useState("8000");
  const [maxModelLen, setMaxModelLen] = useState("");
  const [gpuMemUtil, setGpuMemUtil] = useState("0.9");
  const [copied, setCopied] = useState(false);
  const [localModels, setLocalModels] = useState<string[]>([]);

  useEffect(() => {
    window.api.listLocalModels().then(setLocalModels);
    window.api.getSettings().then((s: Record<string, unknown>) => {
      if (s.defaultModel) setModel(s.defaultModel as string);
      if (s.defaultPort) setPort(String(s.defaultPort));
      if (s.defaultGpuMemoryUtilization) setGpuMemUtil(String(s.defaultGpuMemoryUtilization));
      if (s.defaultMaxModelLen) setMaxModelLen(s.defaultMaxModelLen as string);
    });
  }, []);

  const isRunning = serverState.status === "running" || serverState.status === "starting";

  async function handleStart() {
    // Save current config as defaults
    window.api.setSettings({
      defaultModel: model,
      defaultPort: parseInt(port),
      defaultGpuMemoryUtilization: gpuMemUtil ? parseFloat(gpuMemUtil) : 0.9,
      defaultMaxModelLen: maxModelLen,
    });
    await window.api.startServer({
      model,
      port: parseInt(port),
      maxModelLen: maxModelLen ? parseInt(maxModelLen) : undefined,
      gpuMemoryUtilization: gpuMemUtil ? parseFloat(gpuMemUtil) : undefined,
    });
  }

  async function handleStop() {
    await window.api.stopServer();
  }

  function copyEndpoint() {
    if (serverState.endpoint) {
      navigator.clipboard.writeText(serverState.endpoint);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="p-6 max-w-xl">
      <h1 className="text-lg font-medium mb-6">Server</h1>

      <div className="space-y-4">
        {/* Model selection */}
        <div>
          <label className="block text-xs text-neutral-400 mb-1.5">Model</label>
          <input
            type="text"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder="meta-llama/Llama-3.1-8B-Instruct"
            disabled={isRunning}
            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm placeholder:text-neutral-600 focus:outline-none focus:border-neutral-600 disabled:opacity-50"
          />
          {localModels.length > 0 && !isRunning && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {localModels.slice(0, 5).map((m) => (
                <button
                  key={m}
                  onClick={() => setModel(m)}
                  className="text-[11px] px-2 py-0.5 rounded bg-neutral-800 text-neutral-400 hover:text-neutral-200 transition-colors"
                >
                  {m}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Config row */}
        <div className="flex gap-3">
          <div className="flex-1">
            <label className="block text-xs text-neutral-400 mb-1.5">Port</label>
            <input
              type="text"
              value={port}
              onChange={(e) => setPort(e.target.value)}
              disabled={isRunning}
              className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-neutral-600 disabled:opacity-50"
            />
          </div>
          <div className="flex-1">
            <label className="block text-xs text-neutral-400 mb-1.5">Max Model Length</label>
            <input
              type="text"
              value={maxModelLen}
              onChange={(e) => setMaxModelLen(e.target.value)}
              placeholder="auto"
              disabled={isRunning}
              className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm placeholder:text-neutral-600 focus:outline-none focus:border-neutral-600 disabled:opacity-50"
            />
          </div>
          <div className="flex-1">
            <label className="block text-xs text-neutral-400 mb-1.5">GPU Memory</label>
            <input
              type="text"
              value={gpuMemUtil}
              onChange={(e) => setGpuMemUtil(e.target.value)}
              disabled={isRunning}
              className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-neutral-600 disabled:opacity-50"
            />
          </div>
        </div>

        {/* Start/Stop button */}
        <div className="flex items-center gap-3 pt-2">
          {!isRunning ? (
            <button
              onClick={handleStart}
              disabled={!model}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Play size={14} />
              Start Server
            </button>
          ) : (
            <button
              onClick={handleStop}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-medium transition-colors"
            >
              <Square size={14} />
              Stop Server
            </button>
          )}

          {serverState.status === "starting" && (
            <span className="text-sm text-amber-400">Starting...</span>
          )}
        </div>

        {/* Endpoint display */}
        {serverState.endpoint && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-neutral-900 border border-neutral-800">
            <code className="text-sm text-emerald-400 flex-1">{serverState.endpoint}</code>
            <button
              onClick={copyEndpoint}
              className="p-1.5 rounded hover:bg-neutral-800 text-neutral-400 hover:text-neutral-200 transition-colors"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
        )}

        {/* Error display */}
        {serverState.error && (
          <div className="p-3 rounded-lg bg-red-950/30 border border-red-900/50 text-red-400 text-sm">
            {serverState.error}
          </div>
        )}

        {/* GPU Status */}
        <GpuStatus />
      </div>
    </div>
  );
}
