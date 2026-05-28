import React, { useState } from 'react';
import { Search, Pin, PinOff, Play, ChevronLeft, ChevronRight, Hash } from 'lucide-react';

interface PipelineGridProps {
  tickers: string[];
  nameMap: Record<string, string>;
  pinned: string[];
  onTogglePin: (ticker: string) => void;
  onAnalyze: (ticker: string) => void;
  searchQuery: string;
}

export default function PipelineGrid({
  tickers,
  nameMap,
  pinned,
  onTogglePin,
  onAnalyze,
  searchQuery
}: PipelineGridProps) {
  const [currentPage, setCurrentPage] = useState(0);
  const [filterType, setFilterType] = useState<'all' | 'stocks' | 'crypto'>('all');

  const CARDS_PER_PAGE = 12;

  // Filter tickers
  const query = searchQuery.trim().toUpperCase();
  const filtered = tickers.filter((ticker) => {
    const compName = (nameMap[ticker] || '').toUpperCase();
    const matchesSearch = ticker.includes(query) || compName.includes(query);
    if (!matchesSearch) return false;

    const isCrypto = ticker.endsWith('-USD') || ticker.includes('-USD');
    if (filterType === 'stocks') {
      return !isCrypto;
    }
    if (filterType === 'crypto') {
      return isCrypto;
    }
    return true;
  });

  // Sort: pinned first, then alphabetical
  const sorted = [...filtered].sort((a, b) => {
    const aPin = pinned.includes(a);
    const bPin = pinned.includes(b);
    if (aPin && !bPin) return -1;
    if (!aPin && bPin) return 1;
    return a.localeCompare(b);
  });

  const totalPages = Math.max(1, Math.ceil(sorted.length / CARDS_PER_PAGE));
  
  // Safely clamp/bound page index to valid ranges
  const pageIndex = Math.max(0, Math.min(currentPage, totalPages - 1));
  const start = pageIndex * CARDS_PER_PAGE;
  const pageTickers = sorted.slice(start, start + CARDS_PER_PAGE);

  const handlePageJump = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    if (!isNaN(val)) {
      const targetPage = Math.max(1, Math.min(val, totalPages)) - 1;
      setCurrentPage(targetPage);
    }
  };

  const totalCrypto = tickers.filter(t => t.endsWith('-USD') || t.includes('-USD')).length;
  const totalStocks = tickers.length - totalCrypto;

  return (
    <div className="space-y-4">
      {/* Grid Headers / Meta controls / Category Filters */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white p-4 border border-slate-200 rounded-xl shadow-sm">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
          {/* Active Toggles */}
          <div className="bg-slate-100 p-1 rounded-xl flex gap-1 border border-slate-200/40 shrink-0">
            <button
              type="button"
              onClick={() => {
                setFilterType('all');
                setCurrentPage(0);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterType === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <span>All Assets</span>
              <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono leading-none ${
                filterType === 'all' ? 'bg-slate-100 text-slate-800' : 'bg-slate-200/50 text-slate-500'
              }`}>
                {tickers.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setFilterType('stocks');
                setCurrentPage(0);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterType === 'stocks'
                  ? 'bg-white text-blue-600 shadow-sm border border-blue-100'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <span>Stocks</span>
              <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono leading-none ${
                filterType === 'stocks' ? 'bg-blue-50 text-blue-600' : 'bg-slate-200/50 text-slate-500'
              }`}>
                {totalStocks}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setFilterType('crypto');
                setCurrentPage(0);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterType === 'crypto'
                  ? 'bg-white text-amber-600 shadow-sm border border-amber-100'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <span>Crypto</span>
              <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono leading-none ${
                filterType === 'crypto' ? 'bg-amber-50 text-amber-600' : 'bg-slate-200/50 text-slate-500'
              }`}>
                {totalCrypto}
              </span>
            </button>
          </div>
          
          <div className="text-xs text-slate-500 font-mono font-semibold pl-1 self-center">
            {filtered.length} matches
          </div>
        </div>

        {/* Paginated Controller */}
        <div className="flex items-center gap-2 self-end lg:self-auto">
          <button
            onClick={() => setCurrentPage(prev => Math.max(0, prev - 1))}
            disabled={pageIndex === 0}
            className="p-1 px-2 text-xs border border-slate-200 rounded-lg text-slate-600 hover:text-slate-950 hover:bg-slate-50 disabled:opacity-35 transition cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          
          <span className="text-xs text-slate-600 font-mono px-1">
            Page <strong>{pageIndex + 1}</strong> of <strong>{totalPages}</strong>
          </span>

          <button
            onClick={() => setCurrentPage(prev => Math.min(totalPages - 1, prev + 1))}
            disabled={pageIndex >= totalPages - 1}
            className="p-1 px-2 text-xs border border-slate-200 rounded-lg text-slate-600 hover:text-slate-950 hover:bg-slate-50 disabled:opacity-35 transition cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1.5 ml-2 border border-slate-200 rounded-lg px-2 py-0.5 bg-slate-50">
            <Hash className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="number"
              min={1}
              max={totalPages}
              value={pageIndex + 1}
              onChange={handlePageJump}
              className="w-10 text-xs bg-transparent text-slate-800 font-mono focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none font-semibold text-center"
            />
          </div>
        </div>
      </div>

      {pageTickers.length === 0 ? (
        <div className="text-center py-12 border border-dashed border-slate-300 rounded-2xl bg-white text-slate-400 text-sm shadow-sm font-medium">
          No pipeline symbols match your filter metrics. Try another search.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {pageTickers.map((ticker) => {
            const isPinned = pinned.includes(ticker);
            const name = nameMap[ticker] || "Index Component";

            return (
              <div
                key={ticker}
                className={`p-4 border rounded-xl transition bg-white relative group ${
                  isPinned ? "border-blue-500 ring-1 ring-blue-500 shadow" : "border-slate-205 hover:border-slate-300 shadow-sm"
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-mono text-lg font-bold text-slate-900 tracking-wide">
                      {ticker}
                    </h3>
                    <p className="text-xs text-slate-400 font-sans truncate pr-4 max-w-[180px] font-medium">
                      {name}
                    </p>
                  </div>

                  <button
                    onClick={() => onTogglePin(ticker)}
                    className={`p-1.5 rounded-lg transition cursor-pointer ${
                      isPinned 
                        ? "bg-blue-50 text-blue-600" 
                        : "text-slate-400 hover:text-slate-600 bg-slate-50/60 hover:bg-slate-100"
                    }`}
                    title={isPinned ? "Unpin asset" : "Pin asset"}
                  >
                    {isPinned ? <Pin className="w-3.5 h-3.5 fill-blue-600 text-blue-600" /> : <PinOff className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase text-slate-400 font-semibold tracking-wider">
                    {isPinned ? "Pinned Asset" : "Pipeline Asset"}
                  </span>

                  <button
                    onClick={() => onAnalyze(ticker)}
                    className="flex items-center gap-1 text-xs py-1.5 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow shadow-blue-500/10 transition cursor-pointer"
                  >
                    <Play className="w-3 h-3 text-white fill-white" />
                    <span>Analyze</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
