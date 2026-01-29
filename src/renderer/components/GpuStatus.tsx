import { useState, useEffect } from "react";
import { Cpu } from "lucide-react";

interface GpuInfo {
  name: string;
  memoryUsed: number;
  memoryTotal: number;
  utilization: number;
}

export default function GpuStatus() {
  const [gpu, setGpu] = useState<GpuInfo | null>(null);

  useEffect(() => {
    const poll = () => window.api.getGpuInfo().then(setGpu).catch(() => {});
    poll();
    const interval = setInterval(poll, 5000);
    return () => clearInterval(interval);
  }, []);

  if (!gpu) return null;

  const memPercent = Math.round((gpu.memoryUsed / gpu.memoryTotal) * 100);

  return (
    <div className="p-3 rounded-lg bg-neutral-900 border border-neutral-800">
      <div className="flex items-center gap-2 mb-2">
        <Cpu size={14} className="text-neutral-500" />
        <span className="text-xs font-medium text-neutral-300">{gpu.name}</span>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <div className="flex justify-between text-[11px] text-neutral-500 mb-1">
            <span>VRAM</span>
            <span>
              {(gpu.memoryUsed / 1024).toFixed(1)} / {(gpu.memoryTotal / 1024).toFixed(1)} GB
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-neutral-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                memPercent > 90 ? "bg-red-400" : memPercent > 70 ? "bg-amber-400" : "bg-emerald-400"
              }`}
              style={{ width: `${memPercent}%` }}
            />
          </div>
        </div>
        <div className="text-right">
          <div className="text-[11px] text-neutral-500">GPU</div>
          <div className="text-sm font-medium">{gpu.utilization}%</div>
        </div>
      </div>
    </div>
  );
}
