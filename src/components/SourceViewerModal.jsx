import React, { useEffect, useState } from 'react';
import { X, FileText, MapPin, BookOpen } from 'lucide-react';
import { api } from '../api';
import { LoadingState, ErrorBanner } from './ui';

export function SourceViewerModal({ target, onClose }) {
  const [chunks, setChunks] = useState([]);
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!target?.document_id) return;
    setLoading(true);
    setError('');
    api
      .getDocumentChunks(target.document_id)
      .then((res) => {
        setDoc(res.document);
        setChunks(res.chunks || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [target?.document_id]);

  if (!target) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="glass-card flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden border-indigo-400/30"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-700/70 bg-navy-950/70 px-6 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-medium text-indigo-300">
              <BookOpen className="h-3.5 w-3.5" />
              <span>Original Source Verification</span>
              {target.page_label && (
                <span className="badge border border-cyan-400/30 bg-cyan-500/15 text-cyan-200">
                  <MapPin className="h-3 w-3" /> {target.page_label}
                </span>
              )}
            </div>
            <h3 className="mt-1 truncate text-lg font-bold text-white">
              {target.source_file || doc?.original_name || 'Document Preview'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-4">
          {target.excerpt && (
            <div className="rounded-xl border border-cyan-400/30 bg-cyan-500/10 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">Cited Excerpt</p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-100">{target.excerpt}</p>
            </div>
          )}

          {loading ? (
            <LoadingState label="Loading original extracted pages/slides..." />
          ) : error ? (
            <ErrorBanner message={error} />
          ) : (
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Full Document Chunks ({chunks.length})
              </p>
              {chunks.map((ch) => {
                const isHighlighted = target.page_label && ch.page_label === target.page_label;
                return (
                  <div
                    key={ch.id}
                    className={`rounded-xl border p-4 transition ${
                      isHighlighted
                        ? 'border-indigo-400/60 bg-indigo-500/10 ring-1 ring-indigo-400/30'
                        : 'border-slate-700/60 bg-navy-950/60'
                    }`}
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <FileText className="h-3.5 w-3.5 text-indigo-300" />
                        <span className="font-mono text-xs font-semibold text-indigo-200">{ch.page_label}</span>
                        {ch.section_title && ch.section_title !== ch.page_label && (
                          <span className="text-xs text-slate-400">· {ch.section_title}</span>
                        )}
                      </div>
                      <span className="badge bg-slate-800 text-slate-300">{ch.topic_tag}</span>
                    </div>
                    <p className="text-sm leading-relaxed text-slate-200">{ch.content}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
