import React, { useEffect, useState } from 'react';
import { AlertTriangle, RefreshCw, Eye, CheckCircle2, Scale, MapPin } from 'lucide-react';
import { api } from '../api';
import { DocTypeBadge, LoadingState, ErrorBanner, EmptyState, SuccessToast } from '../components/ui';

export function Conflicts({ courses, onInspectSource, onRefreshAll }) {
  const enrolledCourses = courses.filter((c) => c.is_enrolled);
  const [courseFilter, setCourseFilter] = useState('');
  const [conflicts, setConflicts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const loadConflicts = (cid = courseFilter) => {
    setLoading(true);
    api
      .getConflicts(cid || undefined)
      .then((res) => setConflicts(res.conflicts || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadConflicts(courseFilter);
  }, [courseFilter]);

  const handleRescan = async () => {
    setScanning(true);
    setError('');
    try {
      const res = await api.scanConflicts(courseFilter || undefined);
      setToast(`Re-scanned uploaded sources. ${res.conflicts_found} contradiction(s) flagged.`);
      loadConflicts(courseFilter);
      onRefreshAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setScanning(false);
    }
  };

  const toggleReviewed = async (cf) => {
    const nextStatus = cf.status === 'reviewed' ? 'open' : 'reviewed';
    try {
      await api.updateConflictStatus(cf.id, nextStatus);
      loadConflicts(courseFilter);
      onRefreshAll();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Source Conflict Detector</h1>
          <p className="text-sm text-slate-400">
            Automatically surfaces contradictions between lecture slides, textbooks, and friends&apos; notes without picking one arbitrarily.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)} className="input-dark w-auto">
            <option value="">All Enrolled Courses</option>
            {enrolledCourses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.name}
              </option>
            ))}
          </select>
          <button type="button" onClick={handleRescan} disabled={scanning} className="btn-primary shrink-0">
            <RefreshCw className={`h-4 w-4 ${scanning ? 'animate-spin' : ''}`} />
            Re-Scan
          </button>
        </div>
      </div>

      <ErrorBanner message={error} />
      <SuccessToast message={toast} onClose={() => setToast('')} />

      {loading ? (
        <LoadingState label="Analyzing uploaded sources for contradictions..." />
      ) : conflicts.length === 0 ? (
        <EmptyState
          icon={Scale}
          title="No source contradictions detected"
          description="Upload multiple notes or a friend's contradicting notes to test side-by-side conflict detection."
        />
      ) : (
        <div className="space-y-4">
          {conflicts.map((cf) => (
            <div key={cf.id} className="glass-card overflow-hidden border-amber-400/25">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/70 bg-navy-950/70 px-5 py-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <AlertTriangle className={`h-4 w-4 ${cf.severity === 'high' ? 'text-rose-400' : 'text-amber-400'}`} />
                  <span className="text-sm font-bold text-white">{cf.summary}</span>
                  <span className="badge bg-indigo-500/15 text-indigo-300 border border-indigo-400/25">{cf.course_code}</span>
                  <span className="badge bg-slate-800 text-slate-300">{cf.topic}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`badge ${
                      cf.severity === 'high'
                        ? 'border border-rose-400/35 bg-rose-500/15 text-rose-300'
                        : 'border border-amber-400/35 bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {cf.severity.toUpperCase()} · {cf.conflict_type}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleReviewed(cf)}
                    className={`badge cursor-pointer transition ${
                      cf.status === 'reviewed'
                        ? 'border border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                        : 'border border-slate-600 bg-slate-800 text-slate-300 hover:border-emerald-400/40'
                    }`}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    {cf.status === 'reviewed' ? 'Reviewed' : 'Mark Reviewed'}
                  </button>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {/* Source A */}
                  <div className="rounded-xl border border-cyan-400/30 bg-cyan-500/5 p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <DocTypeBadge type={cf.source_a_doc_type} />
                      <span className="badge border border-cyan-400/30 bg-cyan-500/15 font-mono text-cyan-200">
                        <MapPin className="h-3 w-3" /> {cf.source_a_page_label}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-white">{cf.source_a_doc_name}</p>
                    <p className="text-sm leading-relaxed text-slate-200">&ldquo;{cf.source_a_excerpt}&rdquo;</p>
                    <button
                      type="button"
                      onClick={() =>
                        onInspectSource({
                          document_id: cf.source_a_doc_id,
                          source_file: cf.source_a_doc_name,
                          page_label: cf.source_a_page_label,
                          excerpt: cf.source_a_excerpt,
                        })
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200"
                    >
                      <Eye className="h-3.5 w-3.5" /> Inspect Original Source
                    </button>
                  </div>

                  {/* Source B */}
                  <div className="rounded-xl border border-amber-400/30 bg-amber-500/5 p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <DocTypeBadge type={cf.source_b_doc_type} />
                      <span className="badge border border-amber-400/30 bg-amber-500/15 font-mono text-amber-200">
                        <MapPin className="h-3 w-3" /> {cf.source_b_page_label}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-white">{cf.source_b_doc_name}</p>
                    <p className="text-sm leading-relaxed text-slate-200">&ldquo;{cf.source_b_excerpt}&rdquo;</p>
                    <button
                      type="button"
                      onClick={() =>
                        onInspectSource({
                          document_id: cf.source_b_doc_id,
                          source_file: cf.source_b_doc_name,
                          page_label: cf.source_b_page_label,
                          excerpt: cf.source_b_excerpt,
                        })
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200"
                    >
                      <Eye className="h-3.5 w-3.5" /> Inspect Original Source
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-700/70 bg-navy-950/70 px-4 py-3 text-xs text-slate-300">
                  <strong className="text-white">What differs:</strong> {cf.difference_detail}{' '}
                  <span className="text-amber-300">Confirm the official exam definition with your professor or course syllabus.</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
