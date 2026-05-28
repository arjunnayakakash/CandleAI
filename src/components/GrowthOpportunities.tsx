import React, { useState } from 'react';
import { Sparkles, RefreshCw, Layers, ShieldAlert, TrendingUp, Info } from 'lucide-react';
import { OpportunityResult } from '../types';

interface GrowthOpportunitiesProps {
  username: string;
  onAnalyzeTicker: (ticker: string) => void;
  nameMap: Record<string, string>;
  onTriggerAuth?: () => void;
}

export default function GrowthOpportunities({
  username,
  onAnalyzeTicker,
  nameMap,
  onTriggerAuth
}: GrowthOpportunitiesProps) {
  const [results, setResults] = useState<OpportunityResult[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);

  const isGuest = username.startsWith('guest_');

  const runScan = async () => {
    if (isGuest) return;
    setLoading(true);

    try {
      const res = await fetch('/api/market/scan');
      if (res.ok) {
        const data = await res.json();
        setResults(data);
      } else {
        console.error('Scan API failed');
      }
    } catch (e) {
      console.error('Failed scanner requests', e);
    } finally {
      setLoading(false);
    }
  };

  const getSignalBadge = (signal: string) => {
    switch (signal) {
      case 'Strong Buy':
        return <span className="px-2.5 py-1 text-xs rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold">🟢 Strong Buy</span>;
      case 'Buy':
        return <span className="px-2.5 py-1 text-xs rounded-full bg-teal-50 border border-teal-200 text-teal-700 font-semibold">🟢 Buy</span>;
      case 'Watch':
        return <span className="px-2.5 py-1 text-xs rounded-full bg-amber-50 border border-amber-200 text-amber-700 font-medium font-semibold">🟡 Watch</span>;
      default:
        return <span className="px-2.5 py-1 text-xs rounded-full bg-slate-50 border border-slate-200 text-slate-600">⚪ Neutral</span>;
    }
  };

  return (
    <div className="border border-slate-200 rounded-2xl bg-white p-6 shadow-sm relative overflow-hidden">
      {/* Structural Scanner Layout */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
        <div>
          <h3 className="text-base font-bold text-slate-850 flex items-center gap-2.5 font-sans">
            <span className="p-1 px-1.5 rounded-md bg-blue-50 text-blue-600">
              <TrendingUp className="w-5 h-5" />
            </span>
            Growth Opportunities — Kronos Market Scanner
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed font-medium">
            Batch-scans key stock parameters across index baskets. Sorts targets by a composite weighting factor of RSI, 20-day SMA alignment, short velocity slope, and Monte Carlo probability.
          </p>
        </div>

        {!isGuest && (
          <button
            onClick={runScan}
            disabled={loading}
            className="w-full sm:w-auto px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-md flex items-center justify-center gap-2 disabled:opacity-50 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-white ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Processing Telemetries...' : 'Scan Pipeline Matrix'}</span>
          </button>
        )}
      </div>

      {isGuest ? (
        // Locked Guest state notice
        <div className="p-8 border border-slate-200 bg-slate-50/50 rounded-2xl flex flex-col justify-center items-center text-center">
          <ShieldAlert className="w-10 h-10 text-amber-500 mb-3 animate-pulse" />
          <h4 className="text-slate-900 text-sm font-bold mb-1.5 uppercase font-mono tracking-wider">Scanner Pipeline Restricted</h4>
          <p className="text-slate-500 text-xs max-w-md leading-relaxed mb-5">
            Guest sessions are limited. Scanning the real-time S&P / Nasdaq index basket consumes significant server execution overhead and requires a registered user account to access.
          </p>
          <button
            onClick={onTriggerAuth}
            className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-500/25 hover:shadow-blue-500/35 transition-all duration-300 transform hover:scale-[1.02] flex items-center gap-2 cursor-pointer font-sans"
          >
            <Sparkles className="w-4 h-4 text-blue-200" />
            <span>Register or Sign In to unlock the Kronos Scanner</span>
          </button>
        </div>
      ) : loading ? (
        <div className="py-12 flex flex-col items-center justify-center space-y-4 bg-slate-50/50 rounded-xl border border-slate-100">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          <div className="text-center">
            <p className="text-xs font-mono text-blue-600 font-bold">INITIATING DECOMPRESSION PROCESS</p>
            <p className="text-slate-400 text-[10px] mt-1 font-mono font-medium">Parallel fetching stock historical indicators, pricing, RSI levels and MC matrices...</p>
          </div>
        </div>
      ) : results ? (
        <div className="space-y-4">
          <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white shadow-inner">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-mono uppercase text-[10px] font-bold">
                  <th className="p-4 py-3">Rank</th>
                  <th className="p-4 py-3">Ticker</th>
                  <th className="p-4 py-3">Company</th>
                  <th className="p-4 py-3 text-right">Price</th>
                  <th className="p-4 py-3 text-right">RSI (14)</th>
                  <th className="p-4 py-3 text-right">30d Return</th>
                  <th className="p-4 py-3 text-right">Trend Slope</th>
                  <th className="p-4 py-3 text-right">Kronos ↑%</th>
                  <th className="p-4 py-3 text-right">Weight Score</th>
                  <th className="p-4 py-3 text-center">Inference Signal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-sans text-slate-700 bg-white">
                {results.map((opp, idx) => {
                  const company = nameMap[opp.ticker] || "Index Component";
                  return (
                    <tr key={opp.ticker} className="hover:bg-slate-50/80 transition border-b border-slate-50 last:border-0">
                      <td className="p-4 font-mono text-slate-400">{idx + 1}</td>
                      <td className="p-4">
                        <button
                          onClick={() => onAnalyzeTicker(opp.ticker)}
                          className="font-mono font-bold text-blue-600 hover:text-blue-800 cursor-pointer"
                        >
                          {opp.ticker}
                        </button>
                      </td>
                      <td className="p-4 text-slate-500 font-semibold truncate max-w-[180px]">{company}</td>
                      <td className="p-4 text-right font-mono text-slate-900 font-semibold">${opp.price.toFixed(2)}</td>
                      <td className="p-4 text-right font-mono text-slate-600 font-medium">{opp.rsi.toFixed(1)}</td>
                      <td className={`p-4 text-right font-mono font-semibold ${opp.ret_30d >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {opp.ret_30d >= 0 ? '+' : ''}{opp.ret_30d.toFixed(2)}%
                      </td>
                      <td className="p-4 text-right font-mono text-slate-500">
                        {opp.slope_pct >= 0 ? '+' : ''}{opp.slope_pct.toFixed(3)}%/d
                      </td>
                      <td className="p-4 text-right font-mono font-semibold text-amber-600">
                        {opp.upside_prob.toFixed(1)}%
                      </td>
                      <td className="p-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <span className="font-mono font-extrabold text-blue-600">{opp.score}</span>
                          <span className="text-[10px] text-slate-400 font-semibold">/15</span>
                        </div>
                      </td>
                      <td className="p-4 text-center">{getSignalBadge(opp.signal)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex justify-between items-center bg-white pt-2">
            <button
              onClick={() => setInfoOpen(!infoOpen)}
              className="text-[11px] text-slate-500 hover:text-slate-800 flex items-center gap-1 transition"
            >
              <Info className="w-3.5 h-3.5 text-slate-400" />
              <span>How Scoring is Weighted</span>
            </button>
            <button
              onClick={() => setResults(null)}
              className="text-[11px] text-slate-500 hover:text-red-600 font-semibold transition cursor-pointer"
            >
              Clear Scan Results
            </button>
          </div>

          {infoOpen && (
            <div className="p-4 border border-slate-200 bg-slate-50 rounded-xl text-[11px] text-slate-600 space-y-2 leading-relaxed">
              <p>
                <strong>Weighted Composite Score Formulation (Max 15):</strong>
              </p>
              <ul className="list-disc pl-4 space-y-1 font-medium">
                <li><strong>RSI-14 Range (+3):</strong> Targets inside the healthy golden momentum band (40–60) get +3. Buffer ranges (35-40 or 60-65) get +2, oversold conditions get +1.</li>
                <li><strong>Moving Average (+2):</strong> Current prices sitting higher than their rolling 20-day simple moving average (SMA) get +2 for alignment.</li>
                <li><strong>30d Trend Speed (+4):</strong> Extreme velocity above +8% return gets +4. Moderate steps get graded down (+3, +2, +1).</li>
                <li><strong>Slope Acceleration (+3):</strong> Positive regressed slope coefficients based on prices from the last 20 days earn up to +3.</li>
                <li><strong>Monte Carlo Forecast Verification (+3):</strong> Monte Carlo runs scoring a high percentage likelihood of long-range upside earn up to +3 weight.</li>
              </ul>
              <p className="text-slate-400 border-t border-slate-200 pt-2 font-mono">
                Note: Standard strict criteria enforce that if the 10-day Monte Carlo projections score under 50% upside likelihood, the overall weight score automatically decreases by 3 to signal caution.
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="py-10 border border-dashed border-slate-200 bg-slate-50/50 rounded-xl flex flex-col justify-center items-center text-center">
          <p className="text-slate-500 text-xs mb-3 font-semibold">No active indices filtered. Scan the pipeline matrix to discover opportunities.</p>
          <button
            onClick={runScan}
            className="text-xs font-semibold py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition shadow shadow-blue-500/10 cursor-pointer"
          >
            Scan Multi-Market S&P / Nasdaq Basket
          </button>
        </div>
      )}
    </div>
  );
}
