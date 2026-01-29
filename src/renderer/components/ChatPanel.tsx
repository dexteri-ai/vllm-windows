import { useState, useRef, useEffect } from "react";
import { Send, Plus, ChevronDown, ChevronUp } from "lucide-react";
import type { ServerState } from "../../shared/types";

interface Message {
  role: "user" | "assistant" | "system";
  content: string;
}

interface Props {
  serverState: ServerState;
}

export default function ChatPanel({ serverState }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(2048);
  const [systemPrompt, setSystemPrompt] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleNewChat() {
    setMessages([]);
  }

  async function handleSend() {
    if (!input.trim() || !serverState.endpoint || streaming) return;

    const userMsg: Message = { role: "user", content: input.trim() };
    const allMessages: Message[] = [];

    if (systemPrompt.trim()) {
      allMessages.push({ role: "system", content: systemPrompt.trim() });
    }
    allMessages.push(...messages.filter((m) => m.role !== "system"), userMsg);

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setStreaming(true);

    const model = serverState.config?.model || "default";

    try {
      const res = await fetch(`${serverState.endpoint}/v1/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          messages: allMessages.map((m) => ({ role: m.role, content: m.content })),
          stream: true,
          temperature,
          max_tokens: maxTokens,
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Server returned ${res.status}: ${text.slice(0, 200)}`);
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let assistantContent = "";

      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split("\n").filter((l) => l.startsWith("data: "));

        for (const line of lines) {
          const data = line.slice(6);
          if (data === "[DONE]") break;
          try {
            const parsed = JSON.parse(data);
            const delta = parsed.choices?.[0]?.delta?.content || "";
            assistantContent += delta;
            setMessages((prev) => {
              const updated = [...prev];
              updated[updated.length - 1] = { role: "assistant", content: assistantContent };
              return updated;
            });
          } catch {
            // skip malformed chunks
          }
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: `Error: ${message}` },
      ]);
    } finally {
      setStreaming(false);
    }
  }

  if (serverState.status !== "running") {
    return (
      <div className="h-full flex items-center justify-center">
        <p className="text-neutral-500 text-sm">Start the server to use chat.</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="shrink-0 flex items-center justify-between px-4 py-2 border-b border-neutral-800">
        <div className="flex items-center gap-3">
          <button
            onClick={handleNewChat}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 transition-colors"
          >
            <Plus size={14} />
            New Chat
          </button>
          <span className="text-[11px] text-neutral-600">
            {serverState.config?.model}
          </span>
        </div>
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-neutral-500 hover:text-neutral-300 hover:bg-neutral-800 transition-colors"
        >
          Settings
          {showSettings ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        </button>
      </div>

      {/* Settings panel */}
      {showSettings && (
        <div className="shrink-0 px-4 py-3 border-b border-neutral-800 bg-neutral-900/50 space-y-3">
          <div>
            <label className="block text-[11px] text-neutral-500 mb-1">System Prompt</label>
            <textarea
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              placeholder="You are a helpful assistant..."
              rows={2}
              className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-xs placeholder:text-neutral-600 focus:outline-none focus:border-neutral-600 resize-none"
            />
          </div>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-[11px] text-neutral-500 mb-1">
                Temperature: {temperature}
              </label>
              <input
                type="range"
                min="0"
                max="2"
                step="0.1"
                value={temperature}
                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                className="w-full accent-neutral-400"
              />
            </div>
            <div className="w-28">
              <label className="block text-[11px] text-neutral-500 mb-1">Max Tokens</label>
              <input
                type="number"
                value={maxTokens}
                onChange={(e) => setMaxTokens(parseInt(e.target.value) || 2048)}
                min={1}
                max={32768}
                className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-2 py-1 text-xs focus:outline-none focus:border-neutral-600"
              />
            </div>
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-auto p-6 space-y-4">
        {messages.length === 0 && (
          <div className="text-neutral-500 text-sm text-center pt-20">
            Send a message to start chatting.
          </div>
        )}
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`max-w-[80%] ${msg.role === "user" ? "ml-auto" : "mr-auto"}`}
          >
            <div
              className={`rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-neutral-800 text-neutral-100"
                  : "bg-neutral-900 border border-neutral-800 text-neutral-200"
              }`}
            >
              <pre className="whitespace-pre-wrap font-[inherit]">{msg.content}</pre>
            </div>
          </div>
        ))}
        {streaming && (
          <div className="text-neutral-500 text-xs animate-pulse">Generating...</div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <div className="shrink-0 p-4 border-t border-neutral-800">
        <div className="flex gap-2 max-w-3xl mx-auto">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
            placeholder="Type a message..."
            className="flex-1 bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm placeholder:text-neutral-600 focus:outline-none focus:border-neutral-600"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || streaming}
            className="p-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-colors disabled:opacity-30"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
