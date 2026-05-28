import React, { useState, useEffect } from 'react';
import { Shield, Users, Activity, MapPin, Clock, Search, RefreshCw, BarChart, ArrowLeftCircle, HelpCircle, ChevronDown, ChevronRight, Compass } from 'lucide-react';
import { motion } from 'motion/react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface SessionAction {
  timestamp: string;
  type: string;
  description: string;
}

interface SessionLog {
  id: string;
  userId: string;
  type: 'registered' | 'guest';
  loginTime: string;
  lastActive: string;
  duration: number;
  ip: string;
  location: string;
  status?: 'active' | 'logged_out';
  actions?: SessionAction[];
}

interface AdminLogsProps {
  adminUsername: string;
  onBackToMarket: () => void;
}

export default function AdminLogs({ adminUsername, onBackToMarket }: AdminLogsProps) {
  const [sessions, setSessions] = useState<SessionLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterQuery, setFilterQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'registered' | 'guest'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'ended'>('all');
  const [refreshKey, setRefreshKey] = useState(0);
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/admin/sessions?username=${encodeURIComponent(adminUsername)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.sessions) {
          setSessions(data.sessions);
        }
      })
      .catch((err) => console.error('Failed to fetch sessions', err))
      .finally(() => setLoading(false));
  }, [adminUsername, refreshKey]);

  // Derive Stats
  const now = new Date();
  
  // Heartbeats within the last 45 seconds are considered "currently online", except if explicitly logged out
  const isCurrentlyActive = (s: SessionLog) => {
    if (s.status === 'logged_out') return false;
    const lastActiveTime = new Date(s.lastActive).getTime();
    return (now.getTime() - lastActiveTime) < 45000;
  };

  const totalSessions = sessions.length;
  const guestSessionsCount = sessions.filter(s => s.type === 'guest').length;
  const registeredSessionsCount = sessions.filter(s => s.type === 'registered').length;
  
  // Deduplicate all connections based on User Identifier, Session Type, IP Address, and Location to get unique count
  const getTotalUniqueCount = () => {
    const uniqueKeys = new Set<string>();
    sessions.forEach(s => {
      const key = `${s.userId.trim().toLowerCase()}|${s.type}|${s.ip}|${s.location}`;
      uniqueKeys.add(key);
    });
    return uniqueKeys.size;
  };

  const totalUniqueSessionsCount = getTotalUniqueCount();
  
  // Deduplicate active sessions based on User Identifier, Session Type, IP Address, and Location to get unique count
  const getOnlineUniqueCount = () => {
    const uniqueKeys = new Set<string>();
    sessions.forEach(s => {
      if (isCurrentlyActive(s)) {
        const key = `${s.userId.trim().toLowerCase()}|${s.type}|${s.ip}|${s.location}`;
        uniqueKeys.add(key);
      }
    });
    return uniqueKeys.size;
  };

  const onlineCount = getOnlineUniqueCount();
  
  // Avg duration of sessions (completed or ongoing)
  const averageDurationSeconds = sessions.length > 0 
    ? Math.round(sessions.reduce((acc, s) => acc + s.duration, 0) / sessions.length)
    : 0;

  const formatDurationStr = (secs: number) => {
    if (secs < 60) return `${secs}s`;
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins}m ${remainingSecs}s`;
  };

  // Prepare chart data: Logins aggregated by hour or day
  const getChartData = () => {
    // Let's bucket logins by hour of day for the trends chart
    const buckets: Record<string, { time: string; guest: number; registered: number }> = {};
    
    // Fill last 8 hours buckets
    for (let i = 7; i >= 0; i--) {
      const d = new Date();
      d.setHours(d.getHours() - i);
      const hourStr = d.toLocaleTimeString([], { hour: 'numeric', hour12: true });
      buckets[hourStr] = { time: hourStr, guest: 0, registered: 0 };
    }

    sessions.forEach((s) => {
      const logHour = new Date(s.loginTime).toLocaleTimeString([], { hour: 'numeric', hour12: true });
      if (buckets[logHour]) {
        if (s.type === 'guest') buckets[logHour].guest += 1;
        else buckets[logHour].registered += 1;
      } else {
        // also store it as extra bucket if not present
        const label = new Date(s.loginTime).toLocaleTimeString([], { hour: 'numeric', hour12: true });
        buckets[label] = {
          time: label,
          guest: s.type === 'guest' ? 1 : 0,
          registered: s.type === 'registered' ? 1 : 0
        };
      }
    });

    return Object.values(buckets).slice(-8); // return last 8 buckets
  };

  const chartData = getChartData();

  // Filter sessions
  const filteredSessions = sessions.filter((s) => {
    const isMatchedQuery = 
      s.userId.toLowerCase().includes(filterQuery.toLowerCase()) ||
      s.ip.toLowerCase().includes(filterQuery.toLowerCase()) ||
      s.location.toLowerCase().includes(filterQuery.toLowerCase());
      
    const isMatchedType = 
      typeFilter === 'all' || s.type === typeFilter;
      
    const isActiveStatus = isCurrentlyActive(s);
    const isMatchedStatus = 
      statusFilter === 'all' || 
      (statusFilter === 'active' && isActiveStatus) ||
      (statusFilter === 'ended' && !isActiveStatus);

    return isMatchedQuery && isMatchedType && isMatchedStatus;
  }).sort((a, b) => new Date(b.loginTime).getTime() - new Date(a.loginTime).getTime());

  return (
    <div className="space-y-6">
      {/* Admin header */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 border border-slate-800 shadow-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-orange-500/10 rounded-full blur-[80px] pointer-events-none"></div>
        
        <div className="space-y-1 relative z-10">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-orange-500 animate-pulse" />
            <span className="text-xs font-mono font-bold tracking-widest text-orange-400 uppercase">Administrator Security Portal</span>
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight">
            CandleAI — Analytics & Session Audit Logs
          </h2>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            Monitor guest access, persistent user profiles, network endpoints, connection origin mappings, and exact application usage durations dynamically.
          </p>
        </div>

        <button
          onClick={onBackToMarket}
          className="px-4 py-2.5 bg-slate-800 hover:bg-slate-750 border border-slate-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition cursor-pointer relative z-10 shrink-0"
        >
          <ArrowLeftCircle className="w-4 h-4 text-orange-400" />
          <span>Back to Market Suite</span>
        </button>
      </div>

      {/* Metrics Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {/* Total Sessions */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-4 shadow-sm">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <Users className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] uppercase font-bold text-slate-400 font-mono">Total Connections</span>
            <div className="text-xl font-bold text-slate-800 font-mono">{totalSessions}</div>
          </div>
        </div>

        {/* Total Unique Connections */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-4 shadow-sm">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <Users className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] uppercase font-bold text-slate-400 font-mono">Total Unique Connections</span>
            <div className="text-xl font-bold text-slate-800 font-mono">{totalUniqueSessionsCount}</div>
          </div>
        </div>

        {/* Live connections */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-4 shadow-sm relative overflow-hidden">
          <span className="absolute top-2 right-2 flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <Activity className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] uppercase font-bold text-slate-400 font-mono">Currently Online</span>
            <div className="text-xl font-bold text-slate-800 font-mono">{onlineCount}</div>
          </div>
        </div>

        {/* Guest Sessions */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-4 shadow-sm">
          <div className="p-3 bg-slate-100 text-slate-600 rounded-xl">
            <Clock className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] uppercase font-bold text-slate-400 font-mono">Guest Sessions</span>
            <div className="text-xl font-bold text-slate-800 font-mono">{guestSessionsCount}</div>
          </div>
        </div>

        {/* Registered Active Logins */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-4 shadow-sm">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <Shield className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] uppercase font-bold text-slate-400 font-mono">Registered Logins</span>
            <div className="text-xl font-bold text-slate-800 font-mono">{registeredSessionsCount}</div>
          </div>
        </div>

        {/* Avg. session time */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-4 shadow-sm">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <Clock className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] uppercase font-bold text-slate-400 font-mono">Avg. Duration</span>
            <div className="text-xl font-bold text-slate-800 font-mono">{formatDurationStr(averageDurationSeconds)}</div>
          </div>
        </div>
      </div>

      {/* Analytics chart and filter banner */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trend Area Chart */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <BarChart className="w-4 h-4 text-slate-500" />
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Connection Frequency Analytics</h3>
            </div>
            <span className="text-[10px] px-2 py-0.5 border border-slate-200 bg-slate-50 rounded-full font-mono text-slate-400">Past 8 Hours</span>
          </div>

          <div className="h-48 w-full font-mono text-slate-400 text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRegistered" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorGuest" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="time" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                <Tooltip contentStyle={{ background: '#0f172a', border: 'none', borderRadius: '8px', color: 'white', fontSize: '11px' }} />
                <Area type="monotone" name="Registered" dataKey="registered" stroke="#4f46e5" strokeWidth={2} fillOpacity={1} fill="url(#colorRegistered)" />
                <Area type="monotone" name="Guest Users" dataKey="guest" stroke="#2563eb" strokeWidth={1.5} fillOpacity={1} fill="url(#colorGuest)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Audit Instructions */}
        <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-2xl p-5 border border-slate-800 shadow-inner flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-orange-400" />
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-300">Security Best Practices</h3>
            </div>
            <div className="space-y-2 text-xs text-slate-300 leading-relaxed font-sans">
              <p>
                <strong>Guest sessions</strong> default to high analytical safety standard bounds, persisting data purely inside the sandboxed local client context.
              </p>
              <p>
                <strong>Heartbeat updates</strong> run continuously every 10 seconds to estimate active session durations and connection health without server burden.
              </p>
              <p>
                <strong>Geolocations</strong> use real-time asynchronous background resolution via secure endpoints.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span>Terminal: Secure SSL</span>
            <span>v1.2.0</span>
          </div>
        </div>
      </div>

      {/* Filters and List table of session logs */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div className="flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 text-slate-500 cursor-pointer hover:rotate-45 transition duration-350 ${loading ? 'animate-spin' : ''}`} onClick={() => setRefreshKey(prev => prev + 1)} />
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Log Database Records ({filteredSessions.length})</h3>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            {/* Search Input */}
            <div className="relative flex-1 sm:flex-initial">
              <Search className="absolute left-3 w-3.5 h-3.5 text-slate-400 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filter by user, IP, geo location..."
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                className="w-full sm:w-60 bg-slate-50 border border-slate-200 text-slate-800 rounded-xl py-2 pl-9 pr-3 text-xs placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition"
              />
            </div>

            {/* Type Filter */}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="bg-slate-50 border border-slate-200 text-slate-600 rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-blue-500 font-semibold cursor-pointer"
            >
              <option value="all">Types (All)</option>
              <option value="registered">Registered Only</option>
              <option value="guest">Guest Only</option>
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="bg-slate-50 border border-slate-200 text-slate-600 rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-blue-500 font-semibold cursor-pointer"
            >
              <option value="all">Status (All)</option>
              <option value="active">Active Now</option>
              <option value="ended">Ended Sessions</option>
            </select>
          </div>
        </div>

        {/* Sessions table */}
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-mono text-[10px] text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-3 w-10 text-center"></th>
                <th className="py-3 px-4 font-bold">User Identifier</th>
                <th className="py-3 px-4 font-bold">Session Type</th>
                <th className="py-3 px-4 font-bold">Login Timestamp</th>
                <th className="py-3 px-4 font-bold">Last Active</th>
                <th className="py-3 px-4 font-bold">Accrued Duration</th>
                <th className="py-3 px-4 font-bold">Origin IP Address</th>
                <th className="py-3 px-4 font-bold">Location Origin</th>
                <th className="py-3 px-4 font-bold text-center">Connection Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-sans text-slate-600">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400 font-semibold">
                    <RefreshCw className="w-5 h-5 mx-auto animate-spin mb-2 text-slate-300" />
                    Querying sessions database...
                  </td>
                </tr>
              ) : filteredSessions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400 font-semibold font-mono">
                    No matching login records found
                  </td>
                </tr>
              ) : (
                filteredSessions.map((session) => {
                  const active = isCurrentlyActive(session);
                  const isExpanded = expandedSessionId === session.id;
                  return (
                    <React.Fragment key={session.id}>
                      <tr 
                        onClick={() => setExpandedSessionId(isExpanded ? null : session.id)}
                        className={`hover:bg-slate-50/75 transition cursor-pointer select-none ${isExpanded ? 'bg-slate-50/50' : ''}`}
                      >
                        <td className="py-3.5 px-3 text-center">
                          <button 
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedSessionId(isExpanded ? null : session.id);
                            }}
                            className="p-1 rounded-lg hover:bg-slate-200/60 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4 text-slate-500" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-slate-500" />
                            )}
                          </button>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-800 font-mono">
                          {session.userId}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] uppercase font-bold font-mono tracking-wide ${
                            session.type === 'registered' 
                              ? 'bg-indigo-50 border border-indigo-200 text-indigo-600' 
                              : 'bg-slate-100 border border-slate-200 text-slate-600'
                          }`}>
                            {session.type}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-500 font-mono">
                          {new Date(session.loginTime).toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4 text-slate-500 font-mono">
                          {new Date(session.lastActive).toLocaleTimeString()}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-medium text-slate-700">
                          {formatDurationStr(session.duration)}
                        </td>
                        <td className="py-3.5 px-4 text-slate-500 font-mono">
                          {session.ip}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            <span className="font-semibold text-slate-700">{session.location}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <div className="inline-flex items-center gap-1.5 font-mono">
                            <span className={`w-1.5 h-1.5 rounded-full ${
                              active ? 'bg-emerald-500 animate-pulse' : (session.status === 'logged_out' ? 'bg-red-400' : 'bg-slate-300')
                            }`}></span>
                            <span className={`text-[10px] uppercase font-bold ${
                              active ? 'text-emerald-600' : (session.status === 'logged_out' ? 'text-red-500' : 'text-slate-400')
                            }`}>
                              {active ? 'Online' : (session.status === 'logged_out' ? 'Logged Out' : 'Ended')}
                            </span>
                          </div>
                        </td>
                      </tr>
                      {/* Expanded Activity Trace Block */}
                      {isExpanded && (
                        <tr className="bg-slate-50/40">
                          <td colSpan={9} className="py-4 px-6 border-y border-slate-100 shadow-inner bg-slate-50/50">
                            <div className="space-y-4 max-w-5xl">
                              <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                                <Compass className="w-4 h-4 text-indigo-600" />
                                <h4 className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                                  Audit Action Pathway & Interactive Summary Ledger
                                </h4>
                              </div>

                              {session.actions && session.actions.length > 0 ? (
                                <div className="relative pl-6 border-l-2 border-slate-200 space-y-4 my-2">
                                  {session.actions.map((act, actIdx) => {
                                    // Theme different actions
                                    let badgeColor = "bg-slate-100 text-slate-600 border-slate-200";
                                    if (act.type === 'session_start') {
                                      badgeColor = "bg-blue-50 text-blue-700 border-blue-200";
                                    } else if (act.type === 'chat_interaction') {
                                      badgeColor = "bg-violet-50 text-violet-700 border-violet-200";
                                    } else if (act.type === 'view_ticker') {
                                      badgeColor = "bg-emerald-50 text-emerald-700 border-emerald-200";
                                    } else if (act.type === 'pin_ticker' || act.type === 'unpin_ticker') {
                                      badgeColor = "bg-amber-50 text-amber-700 border-amber-200";
                                    } else if (act.type === 'save_search' || act.type === 'remove_search') {
                                      badgeColor = "bg-pink-50 text-pink-700 border-pink-200";
                                    } else if (act.type === 'session_expired') {
                                      badgeColor = "bg-rose-50 text-rose-700 border-rose-200";
                                    }

                                    return (
                                      <div key={actIdx} className="relative flex flex-col md:flex-row md:items-center gap-1.5 md:gap-4 text-xs">
                                        {/* Timeline anchor node */}
                                        <span className="absolute -left-[31px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-white border border-slate-300 shadow-sm">
                                          <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
                                        </span>

                                        {/* Action timestamp */}
                                        <div className="text-[10px] text-slate-400 font-mono w-24 shrink-0 font-medium">
                                          {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                        </div>

                                        {/* Action label badge */}
                                        <div className={`px-2 py-0.5 rounded-lg text-[9px] font-bold uppercase tracking-wide font-mono border shrink-0 ${badgeColor}`}>
                                          {act.type.replace('_', ' ')}
                                        </div>

                                        {/* Content text */}
                                        <div className="text-slate-700 font-medium flex-1">
                                          {act.description}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <p className="text-[11px] text-slate-400 font-mono font-medium italic">
                                  No interactive client-side behaviors recorded for this connection session.
                                </p>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
