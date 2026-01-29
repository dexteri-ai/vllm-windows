import { useState, useEffect } from "react";
import { Search, Download, Loader2, X } from "lucide-react";

interface Model {
  id: string;
  author: string;
  name: string;
  downloads: number;
  likes: number;
}

interface DownloadState {
  progress: number;
  status: "downloading" | "complete" | "error";
  error?: string;
}

export default function ModelBrowser() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Model[]>([]);
  const [searching, setSearching] = useState(false);
  const [downloads, setDownloads] = useState<Record<string, DownloadState>>({});

  useEffect(() => {
    const unsub = window.api.onDownloadProgress((progress: unknown) => {
      const p = progress as { modelId: string; progress: number; status: string; error?: string };
      setDownloads((prev) => ({
        ...prev,
        [p.modelId]: {
          progress: p.progress,
          status: p.status as DownloadState["status"],
          error: p.error,
        },
      }));
    });
    return () => { unsub(); };
  }, []);

  async function handleSearch() {
    if (!query.trim()) return;
    setSearching(true);
    try {
      const models = await window.api.searchModels(query);
      setResults(models);
    } finally {
      setSearching(false);
    }
  }

  function handleDownload(modelId: string) {
    window.api.downloadModel(modelId);
  }

  function handleCancel(modelId: string) {
    window.api.cancelDownload(modelId);
  }

  function formatNumber(n: number): string {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
    if (n >= 1_000) return (n / 1_000).toFixed(1) + "k";
    return String(n);
  }

  return (
    <div className="p-6">
      <h1 className="text-lg font-medium mb-6">Models</h1>

      {/* Search bar */}
      <div className="flex gap-2 mb-6 max-w-xl">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder="Search HuggingFace models..."
            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg pl-9 pr-3 py-2 text-sm placeholder:text-neutral-600 focus:outline-none focus:border-neutral-600"
          />
        </div>
        <button
          onClick={handleSearch}
          disabled={searching}
          className="px-4 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-sm font-medium transition-colors disabled:opacity-50"
        >
          {searching ? <Loader2 size={14} className="animate-spin" /> : "Search"}
        </button>
      </div>

      {/* Results */}
      <div className="space-y-2 max-w-xl">
        {results.map((m) => {
          const dl = downloads[m.id];
          const isDownloading = dl?.status === "downloading";
          const isComplete = dl?.status === "complete";
          const isError = dl?.status === "error";

          return (
            <div
              key={m.id}
              className="p-3 rounded-lg bg-neutral-900 border border-neutral-800 hover:border-neutral-700 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{m.id}</div>
                  <div className="text-xs text-neutral-500 mt-0.5">
                    {formatNumber(m.downloads)} downloads
                  </div>
                </div>

                {isDownloading ? (
                  <button
                    onClick={() => handleCancel(m.id)}
                    className="shrink-0 p-2 rounded-lg hover:bg-neutral-800 text-amber-400 hover:text-amber-300 transition-colors"
                    title="Cancel download"
                  >
                    <X size={16} />
                  </button>
                ) : isComplete ? (
                  <span className="text-xs text-emerald-400 font-medium px-2">Downloaded</span>
                ) : (
                  <button
                    onClick={() => handleDownload(m.id)}
                    className="shrink-0 p-2 rounded-lg hover:bg-neutral-800 text-neutral-400 hover:text-neutral-200 transition-colors"
                    title="Download model"
                  >
                    <Download size={16} />
                  </button>
                )}
              </div>

              {/* Progress bar */}
              {isDownloading && (
                <div className="mt-2">
                  <div className="h-1.5 rounded-full bg-neutral-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amber-400 transition-all"
                      style={{ width: `${Math.round(dl.progress * 100)}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-neutral-500 mt-1">
                    {Math.round(dl.progress * 100)}%
                  </div>
                </div>
              )}

              {/* Error message */}
              {isError && dl.error && (
                <div className="text-xs text-red-400 mt-1">{dl.error}</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
