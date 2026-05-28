import React, { useState, useEffect } from 'react';
import { RefreshCw, Target, CheckCircle2, TrendingDown, HelpCircle, Activity } from 'lucide-react';
import { ForecastLogEntry } from '../types';

interface ProjectionAccuracyProps {
  username: string;
  ticker: string;
}

export default function ProjectionAccuracy({ username, ticker }: ProjectionAccuracyProps) {
  const [log, setLog] = useState<ForecastLogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const formatNum = (v: number | null | undefined, decimals = 2): string => {
    if (v === null || v === undefined || isNaN(v)) return '—';
    return v.toFixed(decimals);
  };

  const fetchLog = async () => {
    try {
      const res = await fetch(`/api/market/forecast-log?username=${encodeURIComponent(username)}&symbol=${encodeURIComponent(ticker)}`);
      if (res.ok) {
        const data = await res.json();
        setLog(data);
      }
    } catch (e) {
      console.error('Failed to get accuracy logs', e);
    }
  };

  useEffect(() => {
    fetchLog();
  }, [username, ticker]);

  const handleRefreshActuals = async () => {
    setRefreshing(true);
    try {
      const res = await fetch('/api/market/refresh-actuals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, symbol: ticker }),
      });
      if (res.ok) {
        await fetchLog();
      }
    } catch (e) {
      console.error('Could not refresh actual nodes', e);
    } finally {
      setRefreshing(false);
    }
  };

  // Generate 10 trading business days ahead to construct our accuracy table
  const getUpcomingBusinessDays = (count: number) => {
    const dates: string[] = [];
    let current = new Date();
    while (dates.length < count) {
      current.setDate(current.getDate() + 1);
      const day = current.getDay();
      if (day !== 0 && day !== 6) {
        dates.push(current.toISOString().split('T')[0]);
      }
    }
    return dates;
  };

  const upcomingDays = getUpcomingBusinessDays(10);

  // Group database log records by target date
  const dbRecordsByTarget = log.reduce((acc, row) => {
    acc[row.target_date] = row;
    return acc;
  }, {} as Record<string, ForecastLogEntry>);

  // Compute stats for resolved rows where actual close is not null
  const resolved = log.filter((row) => row.actual_price !== null);
  let resolvedCount = resolved.length;
  let liveMAE = 0;
  let avgErrorPct = 0;

  if (resolvedCount > 0) {
    let absErrSum = 0;
    let pctErrSum = 0;
    resolved.forEach((row) => {
      const actual = row.actual_price!;
      const proj = row.projected_price;
      const absErr = Math.abs(actual - proj);
      const pctErr = (absErr / proj) * 100;

      absErrSum += absErr;
      pctErrSum += pctErr;
    });
    liveMAE = absErrSum / resolvedCount;
    avgErrorPct = pctErrSum / resolvedCount;
  }

  const getStatusBadge = (status: string, pctDiff?: number) => {
    if (status === 'Not Yet Run') {
      return <span className="px-2 py-1 rounded bg-slate-100 border border-slate-200 text-slate-500 font-mono text-[10px] font-semibold">🔮 Not Yet Run</span>;
    }
    if (status === 'Pending') {
      return <span className="px-2 py-1 rounded bg-amber-50 border border-amber-200 text-amber-700 font-mono text-[10px] animate-pulse font-semibold">⏳ Pending Close</span>;
    }

    if (pctDiff === undefined) return null;
    const absPct = Math.abs(pctDiff);

    if (absPct <= 1.5) {
      return <span className="px-2 py-1 rounded bg-emerald-50 border border-emerald-250 text-emerald-700 font-mono text-[10px] font-bold">✅ Accurate (≤1.5%)</span>;
    }
    if (absPct <= 4.0) {
      return <span className="px-2 py-1 rounded bg-amber-50 border border-amber-250 text-amber-700 font-mono text-[10px] font-semibold">🟡 Close (≤4.0%)</span>;
    }
    return <span className="px-2 py-1 rounded bg-rose-50 border border-rose-250 text-rose-700 font-mono text-[10px] font-semibold">🔴 Diverged (&gt;4.0%)</span>;
  };

  const getFormattedDate = (dateStr: string) => {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
    return dateStr;
  };

  return (
    <div className="border border-slate-200 bg-white rounded-2xl p-6 space-y-4 shadow-sm">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2.5 font-sans">
            <span className="p-1 px-1.5 bg-blue-50 text-blue-600 rounded-lg">
              <Target className="w-5 h-5 text-blue-600" />
            </span>
            Projection Accuracy Tracker — {ticker}
          </h3>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Tracks logged price expectations against actual indices. Locked targets freeze upon day arrival.
          </p>
        </div>

        <button
          onClick={handleRefreshActuals}
          disabled={refreshing || log.length === 0}
          className="w-full sm:w-auto px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-30 cursor-pointer shadow-sm transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-blue-600 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Refresh Actuals</span>
        </button>
      </div>

      {resolvedCount > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-slate-50/70 border border-slate-200 rounded-xl">
          <div className="p-3 border-r border-slate-200 last:border-0">
            <div className="text-[10px] font-mono text-slate-500 uppercase font-bold">Resolved Forecast Items</div>
            <div className="text-lg font-bold text-slate-900 font-mono mt-0.5">{resolvedCount} Runs</div>
          </div>
          <div className="p-3 border-r border-slate-200 last:border-0">
            <div className="text-[10px] font-mono text-slate-500 uppercase flex items-center gap-1 font-bold">
              Live Backtest MAE
              <span title="Mean Absolute Error of resolved nodes">
                <HelpCircle className="w-3 h-3 text-slate-400" />
              </span>
            </div>
            <div className="text-lg font-bold text-slate-900 font-mono mt-0.5">${formatNum(liveMAE)}</div>
          </div>
          <div className="p-3">
            <div className="text-[10px] font-mono text-slate-500 uppercase font-bold">Avg Deviation Pct</div>
            <div className="text-lg font-bold text-slate-700 font-mono mt-0.5">{formatNum(avgErrorPct)}%</div>
          </div>
        </div>
      )}

      {log.length === 0 ? (
        <div className="py-8 text-center text-slate-400 border border-dashed border-slate-200 bg-slate-50/50 rounded-xl text-xs font-mono font-medium">
          No active forecast parameters cached for {ticker}. Running "Analyze" creates forecast tracking logs.
        </div>
      ) : (
        <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white shadow-inner">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-mono uppercase text-[10px] tracking-wider font-bold">
                <th className="p-4 py-3">Forecast Made On</th>
                <th className="p-4 py-3">Target Date</th>
                <th className="p-4 py-3 text-right">Projected Value</th>
                <th className="p-4 py-3 text-right">Actual Close</th>
                <th className="p-4 py-3 text-right">Deviation Error</th>
                <th className="p-4 py-3 text-center">Status Index</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
              {upcomingDays.map((targetStr) => {
                const dbRow = dbRecordsByTarget[targetStr];

                if (!dbRow) {
                  return (
                    <tr key={targetStr} className="hover:bg-slate-50/50">
                      <td className="p-4 font-mono text-slate-400">—</td>
                      <td className="p-4 font-semibold text-slate-500">{getFormattedDate(targetStr)}</td>
                      <td className="p-4 text-right font-mono text-slate-400">—</td>
                      <td className="p-4 text-right font-mono text-slate-400">—</td>
                      <td className="p-4 text-right font-mono text-slate-400">—</td>
                      <td className="p-4 text-center">{getStatusBadge('Not Yet Run')}</td>
                    </tr>
                  );
                }

                const projected = dbRow.projected_price;
                const actual = dbRow.actual_price;
                const madeOnStr = dbRow.forecast_made_on;

                let errStr = '—';
                let pctDiff = 0;
                let status = 'Pending';

                if (actual !== null && actual !== undefined && projected !== null && projected !== undefined) {
                  const error = actual - projected;
                  pctDiff = (error / projected) * 100;
                  errStr = `${error >= 0 ? '+' : ''}${formatNum(error)} (${pctDiff >= 0 ? '+' : ''}${formatNum(pctDiff, 1)}%)`;
                  status = 'Resolved';
                }

                return (
                  <tr key={targetStr} className="hover:bg-slate-50/50 transition">
                    <td className="p-4 font-mono text-slate-500">{getFormattedDate(madeOnStr)}</td>
                    <td className="p-4 font-bold text-slate-900">{getFormattedDate(targetStr)}</td>
                    <td className="p-4 text-right font-mono font-bold text-indigo-600">${formatNum(projected)}</td>
                    <td className="p-4 text-right font-mono font-bold text-blue-600">
                      {actual !== null && actual !== undefined ? `$${formatNum(actual)}` : <span className="text-slate-400 text-[10px] font-medium font-mono">pending</span>}
                    </td>
                    <td className={`p-4 text-right font-mono font-semibold ${actual !== null ? (pctDiff >= 0 ? 'text-emerald-600' : 'text-rose-600') : 'text-slate-400'}`}>
                      {errStr}
                    </td>
                    <td className="p-4 text-center">
                      {actual !== null ? getStatusBadge(status, pctDiff) : getStatusBadge('Pending')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
