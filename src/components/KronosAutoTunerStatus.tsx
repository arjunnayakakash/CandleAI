import React, { useState, useEffect } from 'react';
import { Cpu, CheckCircle, RefreshCcw, Sparkles, TrendingDown, ArrowDownRight, Calendar, Activity } from 'lucide-react';
import { motion } from 'motion/react';

interface AutoTrainLog {
  timestamp: string;
  indexUsed: string;
  initialLoss: number;
  finalLoss: number;
  reduction: string;
  epochs: number;
}

interface KronosStatus {
  status: 'optimizing' | 'completed';
  lastTrained: string | null;
  history: AutoTrainLog[];
}

export default function KronosAutoTunerStatus() {
  const [statusData, setStatusData] = useState<KronosStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/kronos/status');
      if (res.ok) {
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await res.json();
          setStatusData(data);
        } else {
          console.warn('Expected JSON response from /api/kronos/status but received:', contentType);
        }
      }
    } catch (err) {
      console.error('Failed to resolve kronos training status', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    // Poll status occasionally
    const interval = setInterval(fetchStatus, 20000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex items-center justify-center py-12">
        <RefreshCcw className="w-6 h-6 text-indigo-600 animate-spin mr-3" />
        <span className="text-xs text-slate-500 font-semibold">Resolving model fine-tuning status...</span>
      </div>
    );
  }

  const history = statusData?.history || [];
  const latestRun = history[0];

  return (
    <div id="kronos-automated-status" className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
      {/* Header section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-indigo-100 shrink-0">
            <Cpu className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800 tracking-tight flex items-center gap-2">
              Kronos Automated Optimization Engine
              <span className="text-[10px] font-mono font-bold bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-full border border-emerald-100 uppercase tracking-widest flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                Auto Schedule Active
              </span>
            </h3>
            <p className="text-xs text-slate-500 max-w-xl leading-relaxed">
              Tuning of the multi-head self-attention mechanisms is triggered automatically on a rolling 3-day schedule. Real-time backpropagation processes S&P 500, Nasdaq, and top Digital Currency closes to adapt forecast weights to macro market trends.
            </p>
          </div>
        </div>
        
        {/* Status indicator */}
        <div className="bg-slate-50 border border-slate-100 px-3.5 py-1.5 rounded-xl flex items-center gap-2 text-xs font-semibold shrink-0">
          <Activity className="w-4 h-4 text-indigo-500" />
          <span className="text-slate-500">Model Stage:</span>
          {statusData?.status === 'optimizing' ? (
            <span className="text-amber-600 flex items-center gap-1 font-bold animate-pulse">
              <RefreshCcw className="w-3.5 h-3.5 animate-spin" /> Fitting Attention Weights
            </span>
          ) : (
            <span className="text-indigo-600 font-bold flex items-center gap-1">
              <CheckCircle className="w-3.5 h-3.5 text-indigo-500" /> Fully Optimized
            </span>
          )}
        </div>
      </div>

      {/* Main grids */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left pane: telemetry highlights */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-4 space-y-4">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-widest font-sans">
              Scheduler Telemetry
            </h4>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white border border-slate-100/80 p-3 rounded-xl">
                <div className="text-[10px] uppercase font-bold text-slate-400">Tuning Intervallic</div>
                <div className="text-xs font-bold text-slate-800 mt-1 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                  <span>3 Days (72 Hours)</span>
                </div>
              </div>

              <div className="bg-white border border-slate-100/80 p-3 rounded-xl">
                <div className="text-[10px] uppercase font-bold text-slate-400">Epoch Depth</div>
                <div className="text-xs font-mono font-bold text-slate-800 mt-1">
                  15 Iterations / Run
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-100/80 p-3.5 rounded-xl space-y-2">
              <div className="text-[10px] uppercase font-bold text-slate-400">Tuned Index Underliers & Cryptos</div>
              <div className="flex flex-wrap gap-1.5">
                <span className="text-[10px] font-semibold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-sm border border-indigo-100/40 font-mono">
                  S&P 500 (^GSPC)
                </span>
                <span className="text-[10px] font-semibold bg-purple-50 text-purple-700 px-2 py-0.5 rounded-sm border border-purple-100/40 font-mono">
                  Nasdaq Composite (^IXIC)
                </span>
                <span className="text-[10px] font-semibold bg-amber-50 text-amber-700 px-2 py-0.5 rounded-sm border border-amber-100/40 font-mono">
                  Bitcoin (BTC-USD)
                </span>
                <span className="text-[10px] font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-sm border border-blue-100/40 font-mono">
                  Ethereum (ETH-USD)
                </span>
              </div>
            </div>

            {latestRun ? (
              <div className="bg-indigo-600 text-white rounded-xl p-4 space-y-2 shadow-sm shadow-indigo-100">
                <div className="flex items-center gap-1 text-[10px] font-bold text-indigo-100 uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-spin" />
                  <span>Latest Auto-Tune Performance</span>
                </div>
                <div className="flex justify-between items-baseline">
                  <div className="text-xs text-indigo-200">
                    Loss Reduction
                  </div>
                  <div className="text-xl font-extrabold flex items-center gap-0.5">
                    <ArrowDownRight className="w-5 h-5 shrink-0" />
                    <span>{latestRun.reduction}</span>
                  </div>
                </div>
                <p className="text-[10px] text-indigo-100/80 leading-relaxed font-sans mt-1">
                  Self-attention projection matrices successfully adapted on **{latestRun.indexUsed}**. Cross-Entropy Error decreased from {latestRun.initialLoss} to {latestRun.finalLoss}.
                </p>
              </div>
            ) : (
              <div className="p-4 border border-zinc-200 bg-white rounded-xl text-center text-xs text-slate-400">
                Model initializes fine-tuning queue immediately after server startup. Pending live update...
              </div>
            )}
          </div>
        </div>

        {/* Right pane: timeline list of automatic optimization runs */}
        <div className="lg:col-span-7 flex flex-col justify-between border border-slate-100 bg-slate-50/50 rounded-2xl p-5">
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-widest font-sans flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-emerald-500" />
              Rolling Auto-Training Logs & Error Reductions
            </h4>

            {history.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center py-10">
                <RefreshCcw className="w-6 h-6 text-slate-300 animate-spin mb-2" />
                <p className="text-slate-700 text-xs font-semibold">Tuning queue initializing...</p>
                <p className="text-slate-400 text-[10px] max-w-xs leading-relaxed mt-1">
                  Connecting to S&P and Nasdaq historical dataset APIs to run gradient backpropagation.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] uppercase font-bold text-slate-400">
                      <th className="pb-2.5">Scheduled Date</th>
                      <th className="pb-2.5">Corpus Basket</th>
                      <th className="pb-2.5">Pre-Loss</th>
                      <th className="pb-2.5">Post-Loss</th>
                      <th className="pb-2.5 text-right">Error Delta</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {history.map((log, index) => {
                      const dt = new Date(log.timestamp);
                      const displayDate = dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' (' + dt.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ')';

                      return (
                        <tr key={index} className="hover:bg-white/80 transition-colors duration-150">
                          <td className="py-3 text-slate-500 font-mono text-[11px] font-medium">
                            {displayDate}
                          </td>
                          <td className="py-3 font-semibold text-slate-800">
                            {log.indexUsed}
                          </td>
                          <td className="py-3 font-mono text-slate-600">
                            {log.initialLoss.toFixed(5)}
                          </td>
                          <td className="py-3 font-mono text-emerald-600 font-semibold">
                            {log.finalLoss.toFixed(5)}
                          </td>
                          <td className="py-3 text-right font-bold text-emerald-600">
                            -{log.reduction}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
