import React, { useState, useEffect } from 'react';
import { LogOut, Search, Bookmark, Tag, HelpCircle, Sparkles, TrendingUp, Cpu, X, BookOpen, Shield, Clock } from 'lucide-react';
import AuthGate from './components/AuthGate';
import PipelineGrid from './components/PipelineGrid';
import GrowthOpportunities from './components/GrowthOpportunities';
import InferenceReport from './components/InferenceReport';
import KronosAutoTunerStatus from './components/KronosAutoTunerStatus';
import KronosChatbot from './components/KronosChatbot';
import AdminLogs from './components/AdminLogs';

export default function App() {
  const [username, setUsername] = useState<string | null>(() => localStorage.getItem('username'));
  const [sessionId, setSessionId] = useState<string | null>(() => localStorage.getItem('sessionId'));
  const [adminTabActive, setAdminTabActive] = useState(() => localStorage.getItem('username') === 'admin');
  const [tickers, setTickers] = useState<string[]>([]);
  const [nameMap, setNameMap] = useState<Record<string, string>>({});
  
  // User profile details
  const [pinned, setPinned] = useState<string[]>(["BTC-USD", "AAPL", "MSFT", "NVDA", "TSLA"]);
  const [searches, setSearches] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTicker, setSelectedTicker] = useState<string | null>(null);

  // Load baseline market constituents list
  const loadConstituents = async () => {
    try {
      const res = await fetch('/api/market/constituents');
      if (res.ok) {
        const data = await res.json();
        setTickers(data.tickers || []);
        setNameMap(data.nameMap || {});
      }
    } catch (e) {
      console.error('Failed to resolve index constituencies', e);
    }
  };

  // Synchronize/pull user profile states (pins, saved search list)
  const loadProfile = async (user: string) => {
    if (user.startsWith('guest_')) {
      // Load fallback local registers
      const guestPinned = localStorage.getItem(`${user}_pinned`);
      const guestSearches = localStorage.getItem(`${user}_searches`);
      if (guestPinned) setPinned(JSON.parse(guestPinned));
      if (guestSearches) setSearches(JSON.parse(guestSearches));
      return;
    }

    try {
      const res = await fetch(`/api/user/profile?username=${encodeURIComponent(user)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.pinned) setPinned(data.pinned);
        if (data.searches) setSearches(data.searches);
      }
    } catch (e) {
      console.error('Could not parse user profile configs', e);
    }
  };

  // Push user profile state changes up to the server
  const saveProfile = async (updatedPinned: string[], updatedSearches: string[]) => {
    setPinned(updatedPinned);
    setSearches(updatedSearches);

    if (!username) return;

    if (username.startsWith('guest_')) {
      localStorage.setItem(`${username}_pinned`, JSON.stringify(updatedPinned));
      localStorage.setItem(`${username}_searches`, JSON.stringify(updatedSearches));
      return;
    }

    try {
      await fetch('/api/user/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          pinned: updatedPinned,
          searches: updatedSearches
        })
      });
    } catch (e) {
      console.error('Failed pushing profile updates to remote disk', e);
    }
  };

  useEffect(() => {
    loadConstituents();
  }, []);

  useEffect(() => {
    if (username) {
      loadProfile(username);
    }
  }, [username]);

  useEffect(() => {
    if (!sessionId) return;
    const sendHeartbeat = async () => {
      try {
        await fetch('/api/session/heartbeat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId })
        });
      } catch (e) {
        console.error('Heartbeat sync missed', e);
      }
    };
    sendHeartbeat();
    const interval = setInterval(sendHeartbeat, 10000);
    return () => clearInterval(interval);
  }, [sessionId]);

  const logAction = async (type: string, description: string) => {
    if (!sessionId) return;
    try {
      await fetch('/api/session/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, type, description })
      });
    } catch (e) {
      console.error('Failed to register user action', e);
    }
  };

  // Log active ticker views Automatically
  useEffect(() => {
    if (selectedTicker && sessionId) {
      logAction('view_ticker', `Checked out detailed telemetry for ${selectedTicker}`);
    }
  }, [selectedTicker, sessionId]);

  // Log stock searches with 1.2-second debounce to capture intentional inputs
  useEffect(() => {
    if (!searchQuery.trim() || !sessionId) return;
    const timeout = setTimeout(() => {
      logAction('search_filter', `Filtered pipeline grid with query: "${searchQuery.trim()}"`);
    }, 1200);
    return () => clearTimeout(timeout);
  }, [searchQuery, sessionId]);

  if (!username) {
    return (
      <AuthGate
        onSuccess={(user, sid) => {
          setUsername(user);
          localStorage.setItem('username', user);
          if (sid) {
            setSessionId(sid);
            localStorage.setItem('sessionId', sid);
          }
          if (user === 'admin') {
            setAdminTabActive(true);
          }
        }}
      />
    );
  }

  const handleTogglePin = (ticker: string) => {
    let next: string[];
    const isPinned = pinned.includes(ticker);
    if (isPinned) {
      next = pinned.filter(p => p !== ticker);
      logAction('unpin_ticker', `Removed ${ticker} shortcut from pins`);
    } else {
      next = [...pinned, ticker];
      logAction('pin_ticker', `Pinned ${ticker} shortcut to dashboard`);
    }
    saveProfile(next, searches);
  };

  const handleSaveSearch = () => {
    const term = searchQuery.trim().toUpperCase();
    if (term && !searches.includes(term)) {
      const updated = [...searches, term];
      logAction('save_search', `Saved search filter for "${term}"`);
      saveProfile(pinned, updated);
    }
  };

  const handleRemoveSearch = (e: React.MouseEvent, index: number) => {
    e.stopPropagation();
    const term = searches[index];
    const updated = searches.filter((_, idx) => idx !== index);
    logAction('remove_search', `Deleted saved query history: "${term}"`);
    saveProfile(pinned, updated);
  };

  const handleLogout = () => {
    if (sessionId) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId })
      }).catch(e => console.error('Failed to log logout action on server', e));
    }
    localStorage.removeItem('sessionId');
    localStorage.removeItem('username');
    setSessionId(null);
    setAdminTabActive(false);
    setUsername(null);
    setPinned(["BTC-USD", "AAPL", "MSFT", "NVDA", "TSLA"]);
    setSearches([]);
    setSearchQuery('');
    setSelectedTicker(null);
  };

  const isGuest = username.startsWith('guest_');

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-700 flex flex-col md:flex-row relative">
      {/* Background soft ambient noise glows */}
      <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-blue-500/5 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-0 left-1/4 w-[500px] h-[500px] bg-sky-500/5 rounded-full blur-[120px] pointer-events-none"></div>

      {/* DASHBOARD SIDEBAR CONTAINER */}
      <aside className="w-full md:w-64 border-b md:border-b-0 md:border-r border-slate-800 bg-slate-900 text-slate-300 p-6 flex flex-col justify-between shrink-0 relative z-20">
        <div className="space-y-6">
          {/* Main Title branding */}
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <div className="relative w-9 h-9 flex items-center justify-center text-orange-500">
                <svg className="w-7.5 h-7.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path className="animate-infinity-path" strokeLinecap="round" strokeLinejoin="round" d="M12 12c-2-2.67-4-4-6-4a4 4 0 1 0 0 8c2 0 4-1.33 6-4Zm0 0c2 2.67 4 4 6 4a4 4 0 1 0 0-8c-2 0-4 1.33-6 4Z" />
                </svg>
              </div>
              <div className="flex flex-col">
                <h1 className="text-sm font-extrabold text-white tracking-tight leading-none">
                  Candle<span className="bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">AI</span>
                </h1>
              </div>
            </div>
            <p className="text-[9px] uppercase font-mono tracking-widest text-slate-500 font-bold mt-1">
              Powered by Kronos V2.4
            </p>
          </div>

          {/* User profile tags */}
          <div className="p-3 border border-slate-800 rounded-xl bg-slate-950 flex items-center justify-between">
            <div className="space-y-0.5 max-w-[130px]">
              <div className="text-[10px] font-mono text-slate-500 uppercase font-semibold">Operational Session</div>
              <div className="text-xs font-semibold text-white truncate capitalize">
                {isGuest ? 'Guest User' : username}
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg border border-slate-800 hover:bg-slate-850 text-slate-400 hover:text-white transition cursor-pointer"
              title="End active session"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Admin panel controls (for administrator accounts) */}
          {username === 'admin' && (
            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase text-slate-500 tracking-wider flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-orange-400" />
                <span>Admin Controls</span>
              </div>
              <button
                onClick={() => setAdminTabActive(!adminTabActive)}
                className={`w-full p-2.5 text-xs text-left rounded-xl border transition-all duration-300 flex items-center justify-between font-semibold cursor-pointer ${
                  adminTabActive
                    ? 'bg-orange-600 border-orange-500 text-white shadow-md shadow-orange-950/20'
                    : 'bg-slate-950/40 hover:bg-slate-800/40 border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                <span>Audit Logs Dashboard</span>
                <Shield className="w-3.5 h-3.5 text-orange-400" />
              </button>
            </div>
          )}

          {/* AI Companion Navigator Link */}
          <div className="space-y-2">
            <div className="text-[10px] font-bold uppercase text-slate-500 tracking-wider flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-blue-500" />
              <span>AI Expert Companion</span>
            </div>
            <button
              onClick={() => {
                document.getElementById("kronos-tech-chatbot")?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="w-full p-2.5 text-xs text-left rounded-xl bg-indigo-950/40 hover:bg-indigo-900/40 border border-indigo-500/30 hover:border-indigo-400/50 text-indigo-200 hover:text-white transition-all duration-300 flex items-center justify-between font-medium cursor-pointer shadow-md shadow-indigo-950/20 group"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-1.5 w-1.5 rounded-full bg-indigo-400 animate-pulse"></span>
                <span>Technical Assistant</span>
              </div>
              <Sparkles className="w-3.5 h-3.5 text-indigo-400 group-hover:rotate-12 transition duration-300" />
            </button>
          </div>

          {/* Saved Search Queries */}
          {searches.length > 0 && (
            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase text-slate-500 tracking-wider flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5" />
                <span>Saved Search History</span>
              </div>
              <div className="flex flex-col gap-1.5">
                {searches.map((term, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSearchQuery(term)}
                    className="w-full p-2 py-1.5 text-xs text-left text-slate-300 hover:text-white border border-slate-800 bg-slate-950/40 hover:bg-slate-800/50 rounded-lg flex items-center justify-between transition group font-mono"
                  >
                    <span>{term}</span>
                    <span
                      onClick={(e) => handleRemoveSearch(e, idx)}
                      className="p-0.5 rounded text-slate-500 hover:text-red-400 opacity-60 group-hover:opacity-100 transition"
                      title="Delete saved filter"
                    >
                      <X className="w-3 h-3" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Pinned shortcuts */}
          {pinned.length > 0 && (
            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase text-slate-500 tracking-wider flex items-center gap-1.5">
                <Bookmark className="w-3.5 h-3.5" />
                <span>Pinned Assets Shortcut</span>
              </div>
              <div className="flex flex-col gap-1">
                {pinned.map((p) => (
                  <button
                    key={p}
                    onClick={() => {
                      setSelectedTicker(p);
                      // Scroll to report element
                      setTimeout(() => {
                        document.getElementById("inference-report-pane")?.scrollIntoView({ behavior: 'smooth' });
                      }, 100);
                    }}
                    className={`w-full p-2 text-xs text-left rounded-lg font-mono flex items-center justify-between border transition ${
                      selectedTicker === p
                        ? "bg-slate-800 border-l-4 border-blue-500 text-white"
                        : "bg-slate-950/20 border-slate-850/30 w-full text-slate-400 hover:text-slate-200 hover:bg-slate-800/40"
                    }`}
                  >
                    <span>{p}</span>
                    <span className="text-[10px] opacity-40 uppercase font-sans font-medium">
                      {nameMap[p] ? nameMap[p].substring(0, 16) + "..." : "Equity"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bottom index link references */}
        <div className="pt-6 border-t border-slate-800 mt-6 md:mt-0">
          <a
            href="https://arxiv.org/abs/2508.02739"
            target="_blank"
            rel="noopener noreferrer"
            className="group flex flex-col gap-2 p-3.5 rounded-xl border border-blue-500/30 bg-blue-950/40 hover:bg-blue-900/40 hover:border-blue-400/50 transition duration-300 shadow-md shadow-blue-900/10"
          >
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
              </span>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-blue-400">RESEARCH FOUNDATION</span>
            </div>
            <div className="flex items-center justify-between text-white">
              <span className="text-xs font-semibold tracking-tight group-hover:text-blue-200 transition">Read scientific Kronos Paper</span>
              <BookOpen className="w-4 h-4 text-blue-400 group-hover:scale-110 transition duration-300" />
            </div>
            <p className="text-[10px] text-slate-400 leading-normal font-medium">
              Explore the mathematical methodology and neural architecture behind multi-day projection.
            </p>
          </a>
        </div>
      </aside>

      {/* DASHBOARD CORE CONTENT PANEL */}
      <main className="flex-1 p-6 md:p-8 space-y-8 relative z-10 overflow-y-auto max-w-7xl mx-auto w-full">
        {adminTabActive && username ? (
          <AdminLogs adminUsername={username} onBackToMarket={() => setAdminTabActive(false)} />
        ) : (
          <>
            <header className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse"></span>
                  <h2 className="text-xl font-bold text-slate-850 tracking-tight">
                    CandleAI — Multi-Market Pipeline
                  </h2>
                </div>
                <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
                  Welcome to CandleAI portfolio suite. Filter stock symbols, track historic projections compared to actual index records, and formulate high-precision Monte Carlo curves utilizing the Kronos mathematical inference mechanism.
                </p>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <div className="text-right">
                  <div className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">System Status</div>
                  <div className="text-xs font-semibold text-slate-700 font-mono">Kronos Engine Online</div>
                </div>
                <div className="h-8 w-px bg-slate-200"></div>
                <button
                  onClick={() => {
                    document.getElementById("inference-report-pane")?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-lg shadow-blue-500/20 transition cursor-pointer"
                >
                  Generate Report
                </button>
              </div>
            </header>

            {/* Interactive filtration search and save block */}
            <div className="flex bg-white border border-slate-200 rounded-xl p-4 gap-3 items-center shadow-sm">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 w-4 h-4 text-slate-400 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search ticker symbol (e.g. AAPL) or company name..."
                  className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-sm placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition"
                />
              </div>

              <button
                onClick={handleSaveSearch}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold tracking-wide transition flex items-center gap-1.5 cursor-pointer shrink-0"
                title="Saves current query for fast shortcuts"
              >
                <Tag className="w-3.5 h-3.5 text-slate-500" />
                <span className="hidden sm:inline">Save Search</span>
              </button>
            </div>

            {/* Constutuents Paginated Grid */}
            <section className="space-y-4">
              <h3 className="text-xs font-bold text-slate-600 uppercase tracking-widest flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <span>Active Baskets (S&P 500, Nasdaq 100 & Cryptocurrencies)</span>
                {tickers.length > 0 && (
                  <span className="text-[10px] font-mono normal-case text-slate-500 font-bold bg-slate-100 border border-slate-200/60 px-2.5 py-1 rounded-lg">
                    {tickers.filter(t => t.endsWith('-USD') || t.includes('-USD')).length} Cryptocurrencies · {tickers.length - tickers.filter(t => t.endsWith('-USD') || t.includes('-USD')).length} Stocks
                  </span>
                )}
              </h3>
              <PipelineGrid
                tickers={tickers}
                nameMap={nameMap}
                pinned={pinned}
                onTogglePin={handleTogglePin}
                onAnalyze={(t) => {
                  setSelectedTicker(t);
                  // Smooth scroll to analyze block
                  setTimeout(() => {
                    document.getElementById("inference-report-pane")?.scrollIntoView({ behavior: 'smooth' });
                  }, 100);
                }}
                searchQuery={searchQuery}
              />
            </section>

            {/* Growth Opportunities Momentum Scanner Segment */}
            <section>
              <GrowthOpportunities
                username={username}
                onAnalyzeTicker={(t) => {
                  setSelectedTicker(t);
                  setTimeout(() => {
                    document.getElementById("inference-report-pane")?.scrollIntoView({ behavior: 'smooth' });
                  }, 100);
                }}
                nameMap={nameMap}
                onTriggerAuth={handleLogout}
              />
            </section>

            {/* Inference Analysis pane (chart rendering) */}
            <section id="inference-report-pane" className="scroll-mt-6">
              {selectedTicker ? (
                <InferenceReport ticker={selectedTicker} username={username} />
              ) : (
                <div className="h-44 border border-slate-300 border-dashed rounded-2xl flex flex-col items-center justify-center text-slate-400 bg-white shadow-sm">
                  <Cpu className="w-7 h-7 text-slate-300 animate-pulse mb-1.5" />
                  <p className="text-xs font-semibold uppercase tracking-wider">Please select a pipeline ticker card to generate reports</p>
                </div>
              )}
            </section>

            {/* Model Optimization Fine-Tuning Console */}
            <section>
              <KronosAutoTunerStatus />
            </section>

            {/* Kronos Expert Technical Chatbot */}
            <section>
              <KronosChatbot sessionId={sessionId} />
            </section>
          </>
        )}
      </main>
    </div>
  );
}
