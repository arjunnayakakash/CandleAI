import React, { useState, useEffect } from 'react';
import { ArrowUpRight, ArrowDownRight, RefreshCw, BarChart2, Cpu, Sliders, PlayCircle } from 'lucide-react';
import { Quote, ForecastReport, Forecast24h } from '../types';
import InteractiveLineChart from './InteractiveLineChart';
import ProjectionAccuracy from './ProjectionAccuracy';
import NewsSentiment from './NewsSentiment';

interface InferenceReportProps {
  ticker: string;
  username: string;
}

export default function InferenceReport({ ticker, username }: InferenceReportProps) {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [report, setReport] = useState<ForecastReport | null>(null);
  const [forecast24h, setForecast24h] = useState<Forecast24h | null>(null);
  
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [forecast24hLoading, setForecast24hLoading] = useState(false);

  // Load quote details
  const getQuote = async () => {
    setQuoteLoading(true);
    try {
      const res = await fetch(`/api/market/quote?symbol=${encodeURIComponent(ticker)}`);
      if (res.ok) {
        const data = await res.json();
        setQuote(data);
      }
    } catch (e) {
      console.error('Quote resolution failed', e);
    } finally {
      setQuoteLoading(false);
    }
  };

  // Compile detailed model trajectory report (Structural Trajectory Execution Map)
  const getAnalysisReport = async () => {
    setReportLoading(true);
    try {
      const res = await fetch(`/api/market/analyze?symbol=${encodeURIComponent(ticker)}&username=${encodeURIComponent(username)}`);
      if (res.ok) {
        const data = await res.json();
        setReport(data);
        return data; // returns the generated forecast block
      }
    } catch (e) {
      console.error('Report computation failed', e);
    } finally {
      setReportLoading(false);
    }
    return null;
  };

  // Compile 24h short range Monte Carlo simulations
  const getForecast24h = async (day1Target: number | null) => {
    setForecast24hLoading(true);
    try {
      let url = `/api/market/forecast24h?symbol=${encodeURIComponent(ticker)}`;
      if (day1Target !== null) {
        url += `&day1_target=${day1Target}`;
      }
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setForecast24h(data);
      }
    } catch (e) {
      console.error('24h simulation mapping failed', e);
    } finally {
      setForecast24hLoading(false);
    }
  };

  // Trigger analysis sequence
  const initAnalysis = async () => {
    getQuote();
    const rep = await getAnalysisReport();
    if (rep && rep.forecast && rep.forecast.length > 0) {
      getForecast24h(rep.forecast[0].value);
    } else {
      getForecast24h(null);
    }
  };

  useEffect(() => {
    if (ticker) {
      initAnalysis();
    }
  }, [ticker, username]);

  if (!ticker) {
    return (
      <div className="h-96 flex flex-col items-center justify-center border border-zinc-900 border-dashed rounded-3xl bg-zinc-950/20 text-zinc-500">
        <Cpu className="w-8 h-8 text-zinc-700 animate-pulse mb-2" />
        <p className="text-xs font-mono uppercase tracking-wider">Select a pipeline asset to trigger analytical telemetry</p>
      </div>
    );
  }

  // Calculate percentage delta
  let projectedChangePct = 0;
  let forecastEndVal = 0;
  let lastClosePrice = 0;

  const formatNum = (v: number | null | undefined, decimals = 2): string => {
    if (v === null || v === undefined || isNaN(v)) return '—';
    return v.toFixed(decimals);
  };

  if (report) {
    lastClosePrice = report.history && report.history.length > 0 ? report.history[report.history.length - 1].value : 0;
    forecastEndVal = report.forecast && report.forecast.length > 0 ? report.forecast[report.forecast.length - 1].value : 0;
    projectedChangePct = lastClosePrice ? ((forecastEndVal - lastClosePrice) / lastClosePrice) * 100 : 0;
  }

  // Model progress bar theme coloring
  const getUpsideColorClasses = (p: number) => {
    if (p >= 60) return { bg: 'bg-emerald-500', text: 'text-emerald-600', label: 'Bullish' };
    if (p <= 40) return { bg: 'bg-rose-500', text: 'text-rose-600', label: 'Bearish' };
    return { bg: 'bg-amber-400', text: 'text-amber-600', label: 'Neutral' };
  };

  // Map data structures...
  const getLineChartData = () => {
    if (!report) return [];
    const mergedMap: Record<string, any> = {};

    report.history.forEach((h) => {
      mergedMap[h.date] = { label: h.date, actual: h.value };
    });

    report.backtest.forEach((b) => {
      if (mergedMap[b.date]) {
        mergedMap[b.date].predicted = b.value;
      } else {
        mergedMap[b.date] = { label: b.date, predicted: b.value };
      }
    });

    report.forecast.forEach((f) => {
      if (mergedMap[f.date]) {
        mergedMap[f.date].forecast = f.value;
      } else {
        mergedMap[f.date] = { label: f.date, forecast: f.value };
      }
    });

    return Object.values(mergedMap).sort((a: any, b: any) => a.label.localeCompare(b.label));
  };

  const lineChartData = getLineChartData();

  const mcChartData = forecast24h ? [
    ...forecast24h.hist_times.map((t, idx) => ({
      label: t,
      actual: forecast24h.hist_prices[idx]
    })),
    ...forecast24h.future_times.map((t, idx) => ({
      label: t,
      mean: forecast24h.mean[idx + 1],
      p10: forecast24h.p10[idx + 1],
      p25: forecast24h.p25[idx + 1],
      p75: forecast24h.p75[idx + 1],
      p90: forecast24h.p90[idx + 1]
    }))
  ] : [];

  return (
    <div className="space-y-6">
      {/* Target Asset Headline Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse"></span>
              <span className="text-[10px] font-mono tracking-wider uppercase text-slate-400 font-bold">
                Core Telemetry Stream
              </span>
            </div>
            <h2 id="report-name-banner" className="text-2xl font-bold tracking-tight text-slate-950 flex items-center gap-2 font-sans">
              {ticker}
              <span className="text-slate-500 font-normal text-sm">
                 — {report ? report.companyName : 'Loading Asset Profile...'}
              </span>
            </h2>
            <div className="text-xs text-slate-500">
              Run projections and update indices based on custom Kronos regression logs.
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={initAnalysis}
              disabled={quoteLoading || reportLoading}
              className="p-2 border border-slate-200 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition cursor-pointer flex items-center gap-1.5"
              title="Refresh Telemetry Metrics"
            >
              <RefreshCw className={`w-4 h-4 text-blue-600 ${quoteLoading || reportLoading ? 'animate-spin' : ''}`} />
              <span className="text-xs pr-1 font-semibold">Refresh Telemetry</span>
            </button>
          </div>
        </div>

        {/* Live quote metrics display layout */}
        {quote && (
          <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="space-y-1">
              <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider font-bold">
                Current Valuation  · Realtime
              </div>
              <div className="text-3xl font-extrabold text-slate-900 font-mono flex items-baseline gap-2">
                ${formatNum(quote.price)}
                {quote.change !== null && quote.change !== undefined && quote.change_pct !== null && quote.change_pct !== undefined && (
                  <span className={`text-xs font-semibold flex items-center gap-0.5 ${
                    quote.change >= 0 ? "text-emerald-600" : "text-rose-600"
                  }`}>
                    {quote.change >= 0 ? (
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    ) : (
                      <ArrowDownRight className="w-3.5 h-3.5" />
                    )}
                    {quote.change >= 0 ? "+" : ""}
                    {formatNum(quote.change)} ({quote.change_pct >= 0 ? "+" : ""}
                    {formatNum(quote.change_pct)}%)
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider font-bold">
                Data Stream Source
              </div>
              <p className="text-xs text-slate-600 font-sans font-semibold">
                {quote.source === 'intraday' ? 'Live Intraday Feed (1-min bar interval)' : 'Daily Market Close price logs'}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider font-bold">
                Inference timestamp
              </div>
              <p className="text-xs text-slate-500 font-mono font-medium">
                {quote.timestamp}
              </p>
            </div>
          </div>
        )}
      </div>

      {reportLoading ? (
        <div className="h-96 border border-slate-205 bg-white rounded-3xl flex flex-col items-center justify-center space-y-4 shadow-sm">
          <Cpu className="w-10 h-10 text-blue-600 animate-spin" />
          <div className="text-center space-y-1">
            <p className="text-xs font-mono text-blue-600 font-bold">PROCESSING DETAILED RETRO-REGRESSIONS</p>
            <p className="text-slate-400 text-[10px] font-mono font-medium">Formulating 1,000 Monte Carlo trajectories with standard deviation vectors...</p>
          </div>
        </div>
      ) : report ? (
        <div className="space-y-6">
          {/* Main Trajectory execution plot */}
          <InteractiveLineChart
            data={lineChartData}
            title={`${ticker} — Structural Trajectory Execution Map`}
          />

          {/* Core Telemetry metrics scorecard */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 border border-slate-200 bg-white rounded-2xl space-y-1 shadow-sm">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wide font-bold">Historical Backtest MAE</span>
              <div className="text-xl font-extrabold text-slate-900 font-mono">${formatNum(report.mae)}</div>
              <p className="text-[10px] text-slate-500 leading-normal font-medium">
                Mean Absolute Error compared across the last 100 historical trading backtests.
              </p>
            </div>

            <div className="p-4 border border-slate-200 bg-white rounded-2xl space-y-1 shadow-sm font-semibold">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wide font-bold">Forecast Horizon</span>
              <div className="text-xl font-extrabold text-slate-900 font-mono">{report.horizonDays ?? 10} Business Days</div>
              <p className="text-[10px] text-slate-500 leading-normal font-medium">
                Autoregressive multi-day forecast projections computed through geometric brownian motions.
              </p>
            </div>

            <div className="p-4 border border-slate-200 bg-white rounded-2xl space-y-1 shadow-sm">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wide font-bold">Projected 10-day Delta</span>
              <div className="text-xl font-extrabold text-slate-900 font-mono flex items-baseline gap-1.5">
                ${formatNum(forecastEndVal)}
                <span className={`text-[11px] font-semibold ${projectedChangePct >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  ({projectedChangePct >= 0 ? '+' : ''}{formatNum(projectedChangePct, 1)}%)
                </span>
              </div>
              <p className="text-[10px] text-slate-500 leading-normal font-medium">
                Mean-path close pricing projections computed at the extremity of the 10-day horizon block.
              </p>
            </div>

            <div className="p-4 border border-slate-200 bg-white rounded-2xl space-y-2 shadow-sm">
              <div className="flex justify-between items-baseline">
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wide font-bold">Upside Probability</span>
                <span className={`text-xs font-bold font-mono ${getUpsideColorClasses(report.upsideProb ?? 50).text}`}>
                  {getUpsideColorClasses(report.upsideProb ?? 50).label}
                </span>
              </div>
              <div className="text-xl font-extrabold text-slate-900 font-mono">
                {formatNum(report.upsideProb, 1)}%
              </div>
              <div className="space-y-1">
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${getUpsideColorClasses(report.upsideProb ?? 50).bg}`}
                    style={{ width: `${report.upsideProb ?? 50}%` }}
                  />
                </div>
                <p className="text-[9px] text-slate-400 leading-normal font-medium">
                  Chances of price ending higher than current levels over 1,000 paths.
                </p>
              </div>
            </div>
          </div>

          {/* Hourly 24h short simulation block */}
          {forecast24hLoading ? (
            <div className="h-64 border border-slate-200 rounded-2xl flex items-center justify-center gap-2 bg-white shadow-sm text-slate-400 font-semibold font-mono text-xs">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-ping"></span>
              <span>Mapping 24-Hour Intraday Band envelops...</span>
            </div>
          ) : forecast24h ? (
            <InteractiveLineChart
              data={mcChartData}
              title={`${ticker} — Short Range 24-Hour Probabilistic Forecast Map`}
              hasMonteCarloBands={true}
            />
          ) : null}

          {/* Embedded Projection Accuracy log */}
          <ProjectionAccuracy username={username} ticker={ticker} />

          {/* Embedded News headlines sentiment */}
          <NewsSentiment ticker={ticker} />
        </div>
      ) : null}
    </div>
  );
}
