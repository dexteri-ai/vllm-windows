import { useState, useEffect } from "react";
import { RefreshCw, Loader2 } from "lucide-react";

interface WslStatus {
  installed: boolean;
  distros: string[];
  defaultDistro: string | null;
  hasNvidiaGpu: boolean;
  hasCuda: boolean;
  hasPython: boolean;
  hasVllm: boolean;
}

export default function SettingsPanel() {
  const [wslStatus, setWslStatus] = useState<WslStatus | null>(null);
  const [checking, setChecking] = useState(false);

  async function refreshStatus() {
    setChecking(true);
    try {
      const status = await window.api.checkWsl();
      setWslStatus(status);
    } catch {
      // ignore
    }
    setChecking(false);
  }

  useEffect(() => {
    refreshStatus();
  }, []);

  return (
    <div className="p-6 max-w-xl">
      <h1 className="text-lg font-medium mb-6">Settings</h1>

      {/* System Status */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-medium text-neutral-300">System Status</h2>
          <button
            onClick={refreshStatus}
            disabled={checking}
            className="p-1.5 rounded hover:bg-neutral-800 text-neutral-500 hover:text-neutral-300 transition-colors"
            title="Refresh status"
          >
            <RefreshCw size={14} className={checking ? "animate-spin" : ""} />
          </button>
        </div>

        {wslStatus ? (
          <div className="space-y-2">
            <StatusRow label="WSL2" ok={wslStatus.installed} />
            <StatusRow
              label="Linux Distro"
              ok={wslStatus.distros.length > 0}
              detail={wslStatus.defaultDistro || "None"}
            />
            <StatusRow label="NVIDIA GPU" ok={wslStatus.hasNvidiaGpu} />
            <StatusRow label="CUDA" ok={wslStatus.hasCuda} />
            <StatusRow label="Python 3" ok={wslStatus.hasPython} />
            <StatusRow label="vLLM" ok={wslStatus.hasVllm} />
          </div>
        ) : (
          <div className="flex items-center gap-2 text-neutral-500 text-sm">
            <Loader2 size={14} className="animate-spin" />
            Checking system...
          </div>
        )}
      </section>

      {/* About */}
      <section>
        <h2 className="text-sm font-medium text-neutral-300 mb-3">About</h2>
        <div className="text-xs text-neutral-500 space-y-1">
          <p>vLLM Windows v1.0.0</p>
          <p>Run vLLM on Windows through WSL2 with a simple GUI.</p>
        </div>
      </section>
    </div>
  );
}

function StatusRow({ label, ok, detail }: { label: string; ok: boolean; detail?: string }) {
  return (
    <div className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-neutral-900 border border-neutral-800">
      <span className="text-sm">{label}</span>
      <div className="flex items-center gap-2">
        {detail && <span className="text-xs text-neutral-500">{detail}</span>}
        <span
          className={`w-2 h-2 rounded-full ${ok ? "bg-emerald-400" : "bg-red-400"}`}
        />
      </div>
    </div>
  );
}
