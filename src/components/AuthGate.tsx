import React, { useState, useEffect } from 'react';
import { Shield, Key, Sparkles, AlertCircle, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';

interface AuthGateProps {
  onSuccess: (username: string, sessionId?: string) => void;
}

export default function AuthGate({ onSuccess }: AuthGateProps) {
  const [activeTab, setActiveTab] = useState<'login' | 'register' | 'guest'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [marketStatus, setMarketStatus] = useState<string>('Checking market feeds...');

  useEffect(() => {
    fetch('/api/market/status')
      .then((r) => r.json())
      .then((data) => {
        setMarketStatus(data.description);
      })
      .catch(() => setMarketStatus('🔴 Market Feed Offline'));
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!username.trim()) {
      setError('Username is required');
      return;
    }

    if (activeTab !== 'guest' && !password) {
      setError('Password is required');
      return;
    }

    setLoading(true);

    try {
      if (activeTab === 'login') {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Authentication failed');
        } else {
          onSuccess(data.username, data.sessionId);
        }
      } else if (activeTab === 'register') {
        if (password !== confirmPassword) {
          setError('Passwords do not match');
          setLoading(false);
          return;
        }
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Registration failed');
        } else {
          setSuccess('Account created successfully. You can now login.');
          setActiveTab('login');
          setPassword('');
          setConfirmPassword('');
        }
      }
    } catch (err) {
      setError('Network communication failed. Please check backend connection.');
    } finally {
      setLoading(false);
    }
  };

  const loginAsGuest = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/guest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to authenticate guest');
      } else {
        onSuccess(data.username, data.sessionId);
      }
    } catch (err) {
      setError('Network communication failed. Please check backend connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4 relative overflow-hidden">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/5 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-sky-500/5 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 shadow-md relative z-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-2 px-3 py-1 bg-slate-100 border border-slate-200 rounded-full">
            <span className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-pulse"></span>
            <span className="text-[11px] font-mono tracking-wider uppercase text-slate-500 font-bold">
              Pipeline Operational
            </span>
          </div>
          <div className="flex items-center justify-center gap-2.5 mb-2">
            <div className="relative w-9 h-9 flex items-center justify-center text-orange-500">
              <svg className="w-7.5 h-7.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path className="animate-infinity-path" strokeLinecap="round" strokeLinejoin="round" d="M12 12c-2-2.67-4-4-6-4a4 4 0 1 0 0 8c2 0 4-1.33 6-4Zm0 0c2 2.67 4 4 6 4a4 4 0 1 0 0-8c-2 0-4 1.33-6 4Z" />
              </svg>
            </div>
            <h1 id="brand-title" className="text-3xl font-bold tracking-tight text-slate-900 font-sans">
              Candle<span className="text-blue-600">AI</span>
            </h1>
          </div>
        </div>

        {/* Market status badge */}
        <div className="mb-6 p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-center gap-2">
          <span className="text-xs text-slate-600 font-mono text-center font-semibold">
            {marketStatus}
          </span>
        </div>

        {/* Tab triggers */}
        <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-200 mb-6">
          {(['login', 'register', 'guest'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                setError(null);
                setSuccess(null);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg capitalize transition-all cursor-pointer ${
                activeTab === tab
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {tab === 'login' ? 'Sign In' : tab === 'register' ? 'New Account' : 'Guest'}
            </button>
          ))}
        </div>

        {activeTab !== 'guest' ? (
          <form onSubmit={handleAuth} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Username
              </label>
              <div className="relative">
                <Shield className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition"
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <Key className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition"
                  disabled={loading}
                />
              </div>
            </div>

            {activeTab === 'register' && (
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <Key className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Verify password"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition"
                    disabled={loading}
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-red-600 font-medium animate-pulse">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2 text-xs text-emerald-600 font-medium">
                <Sparkles className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            <button
              id="btn-auth-submit"
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm py-3 rounded-xl shadow-lg shadow-blue-500/10 transition flex items-center justify-center gap-1.5 group cursor-pointer"
              disabled={loading}
            >
              <span>{loading ? 'Initializing Pipeline...' : activeTab === 'login' ? 'Sign In' : 'Create Account'}</span>
              {!loading && <ArrowRight className="w-4 h-4 transition group-hover:translate-x-0.5" />}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 space-y-2 leading-relaxed">
              <p>
                <strong>Guest mode is restricted.</strong> Pinned equities, watchlist trackers, saved search histories and quantitative accuracy records will not be permanently stored.
              </p>
              <p>For full analytical memory, register a persistent account.</p>
            </div>

            <button
              onClick={loginAsGuest}
              className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm py-3 rounded-xl border border-slate-200 shadow-sm transition cursor-pointer"
            >
              Continue as Guest
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
