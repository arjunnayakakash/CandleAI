import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, Cpu, ShieldAlert, Sparkles, AlertTriangle, RefreshCcw, BookOpen, Layers } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

export default function KronosChatbot({ sessionId }: { sessionId?: string | null }) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'greeting',
      role: 'model',
      text: 'Hello! I am the **Kronos Technical Assistant**.\n\nI am configured exclusively to answer technical, mathematical, and code-level questions regarding the **Kronos Inference Engine** and its implementation. \n\n*Please note: I cannot answer non-technical questions, discuss politics, or provide any financial/investment advice.*',
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  
  const bottomRef = useRef<HTMLDivElement>(null);

  const suggestedPrompts = [
    { label: 'Attention Mechanism', text: 'How is the multi-head self-attention mechanism calculated in Kronos?' },
    { label: 'Coordinate Descent', text: 'How does Coordinate Descent optimization train the weights without normal backpropagation?' },
    { label: 'Positional Embeddings', text: 'How are sinusoidal positional embeddings coded in Kronos?' },
    { label: 'Scale-Invariant Norm', text: 'What is scale-invariant standard normalization and why is it used?' }
  ];

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || sending) return;

    const userMsgId = `user-${Date.now()}`;
    const newMsg: ChatMessage = {
      id: userMsgId,
      role: 'user',
      text: textToSend,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, newMsg]);
    setInputMessage('');
    setSending(true);
    setErrorText(null);

    // Log chatbot request dynamically
    if (sessionId) {
      fetch('/api/session/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          type: 'chat_interaction',
          description: `Interacted with chatbot asking: "${textToSend.length > 70 ? textToSend.substring(0, 70) + '...' : textToSend}"`
        })
      }).catch(e => console.error('Failed logging action for chat message', e));
    }

    // Filter local message history to feed to Gemini
    const historyPayload = messages.map(msg => ({
      role: msg.role,
      text: msg.text
    }));

    try {
      const res = await fetch('/api/kronos/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          history: historyPayload
        })
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Server returned an error.');
      }

      const data = await res.json();
      const modelMsgId = `model-${Date.now()}`;
      setMessages(prev => [...prev, {
        id: modelMsgId,
        role: 'model',
        text: data.text,
        timestamp: new Date()
      }]);
    } catch (err: any) {
      console.error('Failed to communicate with assistant API:', err);
      setErrorText(err.message || 'Failed to exchange payload with technical assistant.');
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  return (
    <div id="kronos-tech-chatbot" className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
      {/* Header section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-violet-500 to-indigo-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-violet-100 shrink-0">
            <MessageSquare className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800 tracking-tight flex items-center gap-2">
              Kronos Code & Architecture Assistant
              <span className="text-[10px] font-mono font-bold bg-violet-50 text-violet-600 px-2.5 py-0.5 rounded-full border border-violet-100 uppercase tracking-wider">
                Technical Expert
              </span>
            </h3>
            <p className="text-xs text-slate-500 max-w-xl leading-relaxed">
              Ask deep questions about the underlying multi-head self-attention mathematical formulas, Scale-Invariant data pipelines, coordinate descent mutating optimizer, or NodeJS code implementation.
            </p>
          </div>
        </div>

        {/* Safety Badges */}
        <div className="flex flex-wrap gap-2 shrink-0">
          <div className="bg-amber-50/70 border border-amber-100 px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-[10px] font-bold text-amber-700">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>No Investment Advice</span>
          </div>
          <div className="bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-[10px] font-bold text-slate-600">
            <ShieldAlert className="w-3.5 h-3.5 text-slate-600 shrink-0" />
            <span>Refuses Non-Technical Queries</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left pane: interactive details & quick prompts */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-4 space-y-4 h-full flex flex-col justify-between">
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-widest font-sans flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
                Suggested Queries
              </h4>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Click any of these pre-tuned prompts to query the assistant regarding the mathematics or code execution profile:
              </p>

              <div className="space-y-2 pt-1">
                {suggestedPrompts.map((prompt, i) => (
                  <button
                    key={i}
                    onClick={() => handleSendMessage(prompt.text)}
                    disabled={sending}
                    style={{ contentVisibility: 'auto' }}
                    className="w-full text-left bg-white hover:bg-violet-50/40 border border-slate-100 hover:border-violet-200/80 p-2.5 rounded-xl transition-all duration-150 text-xs text-slate-700 font-medium cursor-pointer shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-between"
                  >
                    <span>{prompt.label}</span>
                    <Sparkles className="w-3 h-3 text-violet-400 shrink-0 ml-2" />
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 mt-4 space-y-2 text-[10px] text-slate-400 leading-relaxed">
              <div className="flex items-center gap-1.5 font-bold text-slate-500">
                <Layers className="w-3.5 h-3.5 text-violet-500" />
                <span>Reference Architecture</span>
              </div>
              <p>
                Embedding matrix uses standard sinusoid projections (d_model = 8), paired with self-attention weights queried autoregressively step-by-step. Weights are fit via localized Coordinate Descent random mutations to reduce loss safely on CPU environments.
              </p>
            </div>
          </div>
        </div>

        {/* Right pane: scrollable chat window */}
        <div className="lg:col-span-8 border border-slate-200 rounded-2xl flex flex-col h-[420px] bg-slate-50/30 overflow-hidden">
          {/* Chat scrolling viewport */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
            {messages.map((message) => {
              const isUser = message.role === 'user';
              return (
                <div
                  key={message.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl p-4 text-xs shadow-sm flex flex-col gap-1 ${
                      isUser
                        ? 'bg-indigo-600 text-white rounded-tr-none'
                        : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none'
                    }`}
                  >
                    <div className="markdown-body font-normal leading-relaxed overflow-x-auto select-text prose prose-sm max-w-none">
                      <Markdown>{message.text}</Markdown>
                    </div>
                    <span
                      className={`text-[9px] text-right font-mono mt-1 select-none ${
                        isUser ? 'text-indigo-200' : 'text-slate-400'
                      }`}
                    >
                      {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex justify-start">
                <div className="bg-white border border-slate-200 text-slate-800 max-w-[85%] rounded-2xl rounded-tl-none p-4 text-xs shadow-sm flex items-center gap-2">
                  <RefreshCcw className="w-3.5 h-3.5 text-violet-600 animate-spin" />
                  <span className="text-slate-500 animate-pulse font-medium">Assembling multi-attention vector answer...</span>
                </div>
              </div>
            )}

            {errorText && (
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-700 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="font-semibold">{errorText}</span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Chat input keyboard zone */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(inputMessage);
            }}
            className="border-t border-slate-200 p-3 bg-white flex gap-2 items-center"
          >
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Ask me how attention weights or coordinate descent are coded..."
              disabled={sending}
              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all disabled:opacity-60 disabled:cursor-not-allowed text-slate-800"
            />
            <button
              type="submit"
              disabled={sending || !inputMessage.trim()}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-xl p-2.5 transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
