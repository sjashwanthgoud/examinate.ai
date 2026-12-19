import React from 'react';
import { Loader2, AlertCircle, CheckCircle2, FileText, Presentation, BookOpen, ScrollText, Users } from 'lucide-react';

export function StatCard({ icon: Icon, label, value, sub, accent = 'indigo', onClick }) {
  const palette = {
    indigo: 'from-indigo-500/20 to-indigo-500/5 border-indigo-400/25 text-indigo-300',
    cyan: 'from-cyan-500/20 to-cyan-500/5 border-cyan-400/25 text-cyan-300',
    amber: 'from-amber-500/20 to-amber-500/5 border-amber-400/25 text-amber-300',
    rose: 'from-rose-500/20 to-rose-500/5 border-rose-400/25 text-rose-300',
    emerald: 'from-emerald-500/20 to-emerald-500/5 border-emerald-400/25 text-emerald-300',
    violet: 'from-violet-500/20 to-violet-500/5 border-violet-400/25 text-violet-300',
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={`glass-card group relative overflow-hidden p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-400/40 ${
        onClick ? 'cursor-pointer' : 'cursor-default'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-white">{value}</p>
          {sub && <p className="mt-1 text-xs text-slate-400">{sub}</p>}
        </div>
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-gradient-to-br ${palette[accent] || palette.indigo}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </button>
  );
}

export function LoadingState({ label = 'Loading data...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-slate-400">
      <Loader2 className="h-7 w-7 animate-spin text-indigo-400" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="shrink-0 text-xs font-semibold text-rose-300 underline">
          Retry
        </button>
      )}
    </div>
  );
}

export function SuccessToast({ message, onClose }) {
  if (!message) return null;
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-200">
      <div className="flex items-center gap-2">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
        <span>{message}</span>
      </div>
      {onClose && (
        <button type="button" onClick={onClose} className="text-xs text-emerald-300 hover:text-white">
          Dismiss
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon = FileText, title, description, action }) {
  return (
    <div className="glass-card flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-400/20 bg-indigo-500/10 text-indigo-300">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="text-base font-semibold text-white">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-400">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ProgressRing({ value = 0, size = 76, stroke = 7, color = '#6366f1' }) {
  const clamped = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(148,163,184,0.18)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          className="transition-all duration-500"
        />
      </svg>
      <span className="absolute text-sm font-bold text-white">{clamped}%</span>
    </div>
  );
}

export function DocTypeBadge({ type }) {
  const map = {
    slides: { label: 'Slides', icon: Presentation, cls: 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/25' },
    textbook: { label: 'Textbook', icon: BookOpen, cls: 'bg-indigo-500/15 text-indigo-300 border border-indigo-400/25' },
    notes: { label: 'Notes', icon: FileText, cls: 'bg-slate-500/20 text-slate-300 border border-slate-400/25' },
    friends_notes: { label: "Friend's Notes", icon: Users, cls: 'bg-amber-500/15 text-amber-300 border border-amber-400/25' },
    past_paper: { label: 'Past Paper', icon: ScrollText, cls: 'bg-violet-500/15 text-violet-300 border border-violet-400/25' },
  };
  const cfg = map[type] || map.notes;
  const Icon = cfg.icon;
  return (
    <span className={`badge ${cfg.cls}`}>
      <Icon className="h-3 w-3" />
      {cfg.label}
    </span>
  );
}

export function TopicStatusBadge({ status }) {
  const map = {
    strong: { label: 'Strong', cls: 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25' },
    needs_revision: { label: 'Needs Revision', cls: 'bg-amber-500/15 text-amber-300 border border-amber-400/25' },
    weak: { label: 'Weak', cls: 'bg-rose-500/15 text-rose-300 border border-rose-400/25' },
    not_studied: { label: 'Not Studied', cls: 'bg-slate-500/20 text-slate-300 border border-slate-500/30' },
  };
  const cfg = map[status] || map.not_studied;
  return <span className={`badge ${cfg.cls}`}>{cfg.label}</span>;
}

export function EvidenceBasisBadge({ basis, pastPaperCount = 0 }) {
  if (basis === 'past_paper_verified') {
    return (
      <span className="badge border border-emerald-400/30 bg-emerald-500/15 text-emerald-300">
        Actual Past Paper ({pastPaperCount}Q)
      </span>
    );
  }
  if (basis === 'conflict_verified') {
    return (
      <span className="badge border border-rose-400/30 bg-rose-500/15 text-rose-300">
        Source Conflict Check
      </span>
    );
  }
  if (basis === 'weakness_driven') {
    return (
      <span className="badge border border-amber-400/30 bg-amber-500/15 text-amber-300">
        Weak-Topic Driven
      </span>
    );
  }
  return (
    <span className="badge border border-indigo-400/30 bg-indigo-500/15 text-indigo-300">
      Predicted from Slides/Notes
    </span>
  );
}
