import { useState } from "react";
import { Search, Download, Loader2 } from "lucide-react";

interface Model {
  id: string;
  author: string;
  name: string;
  downloads: number;
  likes: number;
}

export default function ModelBrowser() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Model[]>([]);
  const [searching, setSearching] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);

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

  async function handleDownload(modelId: string) {
    setDownloading(modelId);
    try {
      await window.api.downloadModel(modelId);
    } finally {
      setDownloading(null);
    }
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
        {results.map((m) => (
          <div
            key={m.id}
            className="flex items-center gap-3 p-3 rounded-lg bg-neutral-900 border border-neutral-800 hover:border-neutral-700 transition-colors"
          >
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">{m.id}</div>
              <div className="text-xs text-neutral-500 mt-0.5">
                {formatNumber(m.downloads)} downloads
              </div>
            </div>
            <button
              onClick={() => handleDownload(m.id)}
              disabled={downloading === m.id}
              className="shrink-0 p-2 rounded-lg hover:bg-neutral-800 text-neutral-400 hover:text-neutral-200 transition-colors disabled:opacity-50"
              title="Download model"
            >
              {downloading === m.id ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Download size={16} />
              )}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
