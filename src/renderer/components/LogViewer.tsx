import { useRef, useEffect } from "react";
import { Trash2 } from "lucide-react";
import { useServerLogs } from "../hooks/useIpc";

export default function LogViewer() {
  const { logs, clear } = useServerLogs();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between px-6 py-4">
        <h1 className="text-lg font-medium">Logs</h1>
        <button
          onClick={clear}
          className="p-1.5 rounded hover:bg-neutral-800 text-neutral-500 hover:text-neutral-300 transition-colors"
          title="Clear logs"
        >
          <Trash2 size={14} />
        </button>
      </div>

      <div className="flex-1 overflow-auto px-6 pb-4 font-mono text-xs leading-5">
        {logs.length === 0 ? (
          <div className="text-neutral-600">No logs yet. Start the server to see output.</div>
        ) : (
          logs.map((entry, i) => (
            <div
              key={i}
              className={entry.stream === "stderr" ? "text-amber-400/80" : "text-neutral-400"}
            >
              <span className="text-neutral-600 select-none">
                {new Date(entry.timestamp).toLocaleTimeString()}{" "}
              </span>
              {entry.text}
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
