import React, { useEffect, useState } from 'react';
import { X, Cpu, ShieldCheck, KeyRound, Copy, Check } from 'lucide-react';
import { api } from '../api';
import { LoadingState } from './ui';

export function ConfigModal({ open, onClose }) {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    api
      .getConfigStatus()
      .then(setStatus)
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;

  const copyEnv = () => {
    if (!status?.env_example) return;
    navigator.clipboard.writeText(status.env_example);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="glass-card w-full max-w-xl border-indigo-400/30 p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4 border-b border-slate-700/70 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">AI Engine &amp; Grounding Status</h3>
              <p className="text-xs text-slate-400">Backend-only API keys · Transparent execution mode</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        {loading || !status ? (
          <LoadingState label="Checking backend configuration..." />
        ) : (
          <div className="mt-5 space-y-4">
            <div
              className={`rounded-xl border p-4 ${
                status.gemini_configured
                  ? 'border-emerald-400/30 bg-emerald-500/10'
                  : 'border-amber-400/30 bg-amber-500/10'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <ShieldCheck className={`h-4 w-4 ${status.gemini_configured ? 'text-emerald-400' : 'text-amber-400'}`} />
                {status.gemini_configured ? `Gemini Live Mode (${status.chat_model})` : 'Local Grounded Mode (No GEMINI_API_KEY Set)'}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-200">{status.honesty_notice}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="glass-panel p-3">
                <p className="text-slate-400">Chat Model</p>
                <p className="mt-1 font-mono font-semibold text-slate-100">{status.chat_model}</p>
              </div>
              <div className="glass-panel p-3">
                <p className="text-slate-400">Embedding Engine</p>
                <p className="mt-1 font-mono font-semibold text-slate-100">
                  {status.gemini_configured ? status.embed_model : 'tfidf-local'}
                </p>
              </div>
              <div className="glass-panel p-3">
                <p className="text-slate-400">Grounding Threshold</p>
                <p className="mt-1 font-mono font-semibold text-slate-100">{status.min_relevance_score}</p>
              </div>
              <div className="glass-panel p-3">
                <p className="text-slate-400">Max Upload Size</p>
                <p className="mt-1 font-mono font-semibold text-slate-100">{status.max_file_size_mb} MB</p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                  <KeyRound className="h-3.5 w-3.5 text-indigo-300" />
                  Enable Live Gemini API (create <code className="text-indigo-300">.env</code> in project root)
                </span>
                <button type="button" onClick={copyEnv} className="inline-flex items-center gap-1 text-xs font-medium text-indigo-300 hover:text-indigo-200">
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="overflow-x-auto rounded-xl border border-slate-700/80 bg-navy-950 p-3 font-mono text-xs text-cyan-200">
                {status.env_example}
              </pre>
              <p className="text-[11px] text-slate-400">
                Restart the backend server after saving <code>.env</code>. Never commit <code>.env</code> or expose API keys in frontend code.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
