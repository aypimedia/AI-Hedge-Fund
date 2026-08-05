"use client";

import { useState } from "react";
import { SECTORS } from "@/lib/sectors";
import type { WatchlistItem } from "@/lib/pipeline";

export default function AIHedgeFundDashboard() {
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchWatchlist = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/watchlist", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to generate watchlist");
        setWatchlist(data.watchlist || []);
        return;
      }
      setWatchlist(data.watchlist || []);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-8 font-sans">
      <header className="max-w-7xl mx-auto mb-10 flex flex-col gap-4 border-b border-slate-800 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-emerald-400">AI HEDGE FUND</h1>
          <p className="text-slate-400 text-sm mt-1">Multi-Agent Stock Screener &amp; Research Engine</p>
        </div>
        <button
          onClick={fetchWatchlist}
          disabled={loading}
          className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-6 py-3 rounded-lg transition-all disabled:opacity-50"
        >
          {loading ? "Running Multi-Agent Pipeline..." : "Generate Top 50 Watchlist"}
        </button>
      </header>

      {error && (
        <div className="max-w-7xl mx-auto mb-8 rounded-lg border border-rose-800 bg-rose-950/50 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {/* Allocation Metrics */}
      <section className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-5 gap-4 mb-10">
        {SECTORS.map((sector, i) => (
          <AllocationCard
            key={sector.key}
            title={sector.label}
            percent={`${sector.allocationPercent}%`}
            count={`${sector.quota} Stocks`}
            color={ALLOCATION_COLORS[i % ALLOCATION_COLORS.length]}
          />
        ))}
      </section>

      {/* Watchlist Grid */}
      <section className="max-w-7xl mx-auto">
        <h2 className="text-xl font-semibold mb-4 text-slate-300">
          Top 50 Screened Candidates ({watchlist.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {watchlist.map((item, idx) => (
            <div
              key={`${item.ticker}-${idx}`}
              className="bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition"
            >
              <div className="flex justify-between items-start mb-3">
                <div>
                  <span className="text-2xl font-black text-emerald-400">{item.ticker}</span>
                  <p className="text-xs text-slate-400">{item.name}</p>
                </div>
                <div className="text-right">
                  <span className="text-xs uppercase px-2 py-1 bg-slate-800 rounded text-slate-300">
                    {item.sector}
                  </span>
                  <p className="text-xs font-semibold text-emerald-400 mt-1">
                    Conviction: {item.convictionScore}%
                  </p>
                  <p className="text-xs text-slate-500">Risk: {item.riskLevel}</p>
                </div>
              </div>
              <div className="space-y-2 text-xs text-slate-300 border-t border-slate-800/80 pt-3">
                <p>
                  <strong className="text-emerald-400">Bull Thesis:</strong> {item.bullThesis}
                </p>
                <p>
                  <strong className="text-rose-400">Bear Risk:</strong> {item.bearRisk}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

const ALLOCATION_COLORS = [
  "border-cyan-500",
  "border-emerald-500",
  "border-blue-500",
  "border-amber-500",
  "border-purple-500",
];

function AllocationCard({
  title,
  percent,
  count,
  color,
}: {
  title: string;
  percent: string;
  count: string;
  color: string;
}) {
  return (
    <div className={`bg-slate-900 p-4 rounded-xl border-l-4 ${color}`}>
      <p className="text-xs text-slate-400 uppercase font-semibold">{title}</p>
      <p className="text-2xl font-bold text-slate-100">{percent}</p>
      <p className="text-xs text-slate-500">{count}</p>
    </div>
  );
}
