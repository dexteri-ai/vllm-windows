import { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import ServerPanel from "./components/ServerPanel";
import ModelBrowser from "./components/ModelBrowser";
import ChatPanel from "./components/ChatPanel";
import LogViewer from "./components/LogViewer";
import SetupWizard from "./components/SetupWizard";
import SettingsPanel from "./components/SettingsPanel";
import ErrorBoundary from "./components/ErrorBoundary";
import { useServerState } from "./hooks/useIpc";

type Page = "server" | "models" | "chat" | "logs" | "settings";

export default function App() {
  const [page, setPage] = useState<Page>("server");
  const [setupComplete, setSetupComplete] = useState<boolean | null>(null);
  const serverState = useServerState();

  useEffect(() => {
    window.api.checkWsl().then((status) => {
      setSetupComplete(status.installed && status.hasPython && status.hasVllm);
    });
  }, []);

  if (setupComplete === null) {
    return (
      <div className="h-screen flex items-center justify-center bg-neutral-950">
        <div className="text-neutral-400 text-sm">Checking system...</div>
      </div>
    );
  }

  if (!setupComplete) {
    return <SetupWizard onComplete={() => setSetupComplete(true)} />;
  }

  return (
    <div className="h-screen flex flex-col bg-neutral-950">
      <div className="drag-region h-9 shrink-0" />

      <div className="flex flex-1 min-h-0">
        <Sidebar current={page} onNavigate={(p) => setPage(p as Page)} serverStatus={serverState.status} />
        <main className="flex-1 min-w-0 overflow-auto">
          <ErrorBoundary>
            {page === "server" && <ServerPanel />}
            {page === "models" && <ModelBrowser />}
            {page === "chat" && <ChatPanel serverState={serverState} />}
            {page === "logs" && <LogViewer />}
            {page === "settings" && <SettingsPanel />}
          </ErrorBoundary>
        </main>
      </div>

      <div className="h-7 shrink-0 flex items-center px-3 gap-4 border-t border-neutral-800 text-[11px] text-neutral-500">
        <span className="flex items-center gap-1.5">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              serverState.status === "running"
                ? "bg-emerald-400"
                : serverState.status === "starting"
                ? "bg-amber-400 animate-pulse"
                : serverState.status === "error"
                ? "bg-red-400"
                : "bg-neutral-600"
            }`}
          />
          {serverState.status}
        </span>
        {serverState.endpoint && (
          <span className="text-neutral-400">{serverState.endpoint}</span>
        )}
      </div>
    </div>
  );
}
