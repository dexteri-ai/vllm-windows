import { useEffect, useCallback, useState } from "react";
import type { ServerState, LogEntry } from "../../shared/types";

export function useServerState(): ServerState {
  const [state, setState] = useState<ServerState>({
    status: "stopped",
    endpoint: null,
    error: null,
    config: null,
  });

  useEffect(() => {
    const unsub = window.api.onServerState((s) => setState(s as ServerState));
    return () => { unsub(); };
  }, []);

  return state;
}

export function useServerLogs() {
  const [logs, setLogs] = useState<LogEntry[]>([]);

  useEffect(() => {
    const unsub = window.api.onServerLog((entry) => {
      setLogs((prev) => [...prev.slice(-500), entry as LogEntry]);
    });
    return () => { unsub(); };
  }, []);

  const clear = useCallback(() => setLogs([]), []);
  return { logs, clear };
}
