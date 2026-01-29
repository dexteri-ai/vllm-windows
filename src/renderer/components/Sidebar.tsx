import { Server, Package, MessageSquare, ScrollText, Settings } from "lucide-react";

interface Props {
  current: string;
  onNavigate: (page: string) => void;
  serverStatus: string;
}

const items = [
  { id: "server", label: "Server", icon: Server },
  { id: "models", label: "Models", icon: Package },
  { id: "chat", label: "Chat", icon: MessageSquare },
  { id: "logs", label: "Logs", icon: ScrollText },
] as const;

export default function Sidebar({ current, onNavigate, serverStatus }: Props) {
  return (
    <nav className="w-14 shrink-0 flex flex-col items-center py-2 gap-1 border-r border-neutral-800 no-drag">
      {items.map(({ id, label, icon: Icon }) => {
        const active = current === id;
        return (
          <button
            key={id}
            onClick={() => onNavigate(id)}
            title={label}
            className={`w-10 h-10 flex items-center justify-center rounded-lg transition-colors ${
              active
                ? "bg-neutral-800 text-white"
                : "text-neutral-500 hover:text-neutral-300 hover:bg-neutral-800/50"
            }`}
          >
            <Icon size={18} />
          </button>
        );
      })}

      <div className="mt-auto flex flex-col items-center gap-2 mb-2">
        <button
          onClick={() => onNavigate("settings")}
          title="Settings"
          className={`w-10 h-10 flex items-center justify-center rounded-lg transition-colors ${
            current === "settings"
              ? "bg-neutral-800 text-white"
              : "text-neutral-500 hover:text-neutral-300 hover:bg-neutral-800/50"
          }`}
        >
          <Settings size={18} />
        </button>
        <div
          className={`w-2 h-2 rounded-full ${
            serverStatus === "running"
              ? "bg-emerald-400"
              : serverStatus === "starting"
              ? "bg-amber-400 animate-pulse"
              : serverStatus === "error"
              ? "bg-red-400"
              : "bg-neutral-600"
          }`}
          title={`Server: ${serverStatus}`}
        />
      </div>
    </nav>
  );
}
