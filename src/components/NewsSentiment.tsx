import React, { useState, useEffect } from 'react';
import { Newspaper, MessageSquare, ExternalLink, HelpCircle } from 'lucide-react';
import { NewsItem } from '../types';

interface NewsSentimentProps {
  ticker: string;
}

export default function NewsSentiment({ ticker }: NewsSentimentProps) {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/market/news?symbol=${encodeURIComponent(ticker)}`)
      .then((res) => {
        if (!res.ok) throw new Error('news status error');
        return res.json();
      })
      .then((data) => {
        setNews(data);
      })
      .catch((err) => {
        console.error('Failed to resolve news items', err);
        setNews([]);
      })
      .finally(() => setLoading(false));
  }, [ticker]);

  const getSentimentStyling = (sentiment: 'Positive' | 'Neutral' | 'Negative') => {
    switch (sentiment) {
      case 'Positive':
        return {
          icon: '🟢',
          bg: 'bg-emerald-50 border-emerald-250 text-emerald-700 font-bold',
          span: 'Positive'
        };
      case 'Negative':
        return {
          icon: '🔴',
          bg: 'bg-rose-50 border-rose-250 text-rose-700 font-bold',
          span: 'Negative'
        };
      default:
        return {
          icon: '⚪',
          bg: 'bg-slate-50 border-slate-200 text-slate-500 font-bold',
          span: 'Neutral'
        };
    }
  };

  return (
    <div className="border border-slate-200 rounded-2xl bg-white p-6 space-y-4 shadow-sm">
      <div>
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2.5 font-sans">
          <Newspaper className="w-5 h-5 text-blue-600" />
          News & Sentiment — {ticker}
        </h3>
        <p className="text-xs text-slate-500 mt-1 font-medium">
          Recent headlines parsed and mapped into standard positive / negative sentiment hit rates.
        </p>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center items-center gap-2 bg-slate-50 rounded-xl border border-slate-150">
          <span className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"></span>
          <span className="w-2 h-2 bg-blue-500 rounded-full animate-bounce delay-100"></span>
          <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce delay-200"></span>
          <span className="text-xs font-mono text-blue-600 ml-1 font-bold">Decoding Sentiment Matrix...</span>
        </div>
      ) : news.length === 0 ? (
        <div className="py-8 text-center text-slate-400 border border-dashed border-slate-200 bg-slate-50/50 rounded-xl text-xs font-mono font-medium">
          No recently cached news found for {ticker} symbol.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {news.map((item, idx) => {
            const styling = getSentimentStyling(item.sentiment);

            return (
              <div
                key={idx}
                className="p-4 border border-slate-200 rounded-xl bg-white flex flex-col justify-between hover:border-slate-350 shadow-sm transition"
              >
                <div className="space-y-2">
                  <div className="flex justify-between items-start gap-4">
                    <span className="text-[10px] font-mono text-slate-450 tracking-wider uppercase font-bold">
                      {item.publisher || "Financial News"}
                    </span>

                    {/* Sentiment score indicators */}
                    <div className={`px-2.5 py-0.5 rounded border text-[10px] font-mono flex items-center gap-1.5 ${styling.bg}`}>
                      <span>{styling.icon}</span>
                      <span>{styling.span}</span>
                    </div>
                  </div>

                  <a
                    href={item.url}
                    target="_blank"
                    referrerPolicy="no-referrer"
                    className="font-bold text-slate-900 hover:text-blue-600 text-sm font-sans line-clamp-2 leading-snug tracking-tight cursor-pointer inline-flex items-center gap-1 group"
                  >
                    <span>{item.title}</span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition shrink-0 translate-y-[1px]" />
                  </a>

                  {item.summary && (
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed font-semibold">
                      {item.summary}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-medium text-slate-400">
                  <span className="font-mono">
                    {item.pub_dt}
                  </span>

                  <span className="text-[10px] font-mono" title="Tokens computed">
                    hits: <span className="text-emerald-600 font-bold">+{item.pos_hits}</span> / <span className="text-rose-600 font-bold">-{item.neg_hits}</span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
