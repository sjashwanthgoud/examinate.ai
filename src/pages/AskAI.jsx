import React, { useEffect, useState } from 'react';
import {
  Send,
  ShieldCheck,
  AlertTriangle,
  BookOpen,
  FileSearch,
  Lock,
  Sparkles,
  MessageSquarePlus,
  History,
  Loader2,
  MapPin,
  Ban,
  Layers,
} from 'lucide-react';
import { api } from '../api';
import { ErrorBanner, DocTypeBadge } from '../components/ui';

const QUICK_PROMPTS = [
  { label: 'Grounded + Conflict', q: 'What are the necessary conditions for deadlock and what is Bankers Algorithm?' },
  { label: 'Belady & LRU Conflict', q: "Does LRU page replacement suffer from Belady's anomaly?" },
  { label: 'Multi-Subject (OS+DBMS)', q: 'How does the DBMS buffer pool interact with OS virtual memory and LRU page replacement?' },
  { label: 'Not Covered Test', q: 'Explain quantum teleportation and Shors factoring algorithm for exam prep.' },
];

export function AskAI({ courses, onInspectSource, onNavigate }) {
  const enrolledCourses = courses.filter((c) => c.is_enrolled);
  const [selectedIds, setSelectedIds] = useState([]);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sessionId, setSessionId] = useState(null);
  const [turns, setTurns] = useState([]);
  const [sessions, setSessions] = useState([]);

  useEffect(() => {
    if (!selectedIds.length && enrolledCourses.length) {
      setSelectedIds(enrolledCourses.map((c) => c.id));
    }
  }, [courses]);

  const loadSessions = () => {
    api.getSessions().then((res) => setSessions(res.sessions || [])).catch(() => {});
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const toggleCourse = (id) => {
    const course = courses.find((c) => c.id === id);
    if (!course) return;
    if (!course.is_enrolled) {
      setError(`Access restricted: ${course.code} (${course.name}) is not an enrolled course. Enroll in Materials to query its documents.`);
      return;
    }
    setError('');
    setSelectedIds((prev) => (prev.includes(id) ? (prev.length > 1 ? prev.filter((x) => x !== id) : prev) : [...prev, id]));
  };

  const handleAsk = async (overrideQ = null) => {
    const text = (overrideQ ?? question).trim();
    if (!text || loading) return;
    setError('');
    setLoading(true);
    try {
      const res = await api.askQuestion({
        question: text,
        course_ids: selectedIds,
        session_id: sessionId,
      });
      setSessionId(res.session_id);
      setTurns((prev) => [...prev, { question: text, response: res }]);
      if (!overrideQ) setQuestion('');
      loadSessions();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const openSession = async (id) => {
    try {
      const res = await api.getSession(id);
      setSessionId(res.session.id);
      const paired = [];
      for (const m of res.messages || []) {
        if (m.role === 'assistant' && m.response) {
          paired.push({ question: m.question, response: m.response });
        }
      }
      setTurns(paired);
      if (res.session.course_ids?.length) setSelectedIds(res.session.course_ids);
    } catch (err) {
      setError(err.message);
    }
  };

  const startNewSession = () => {
    setSessionId(null);
    setTurns([]);
    setError('');
  };

  const testUnenrolledGuard = async () => {
    const unenrolled = courses.find((c) => !c.is_enrolled);
    if (!unenrolled) return;
    setError('');
    try {
      await api.askQuestion({
        question: 'Explain TCP three-way handshake.',
        course_ids: [unenrolled.id],
      });
    } catch (err) {
      setError(`Level Up Guard Verified (HTTP ${err.status}): ${err.message}`);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Grounded AI Answer Desk</h1>
          <p className="text-sm text-slate-400">
            Evidence-first RAG workspace. Answers strictly cite uploaded pages/slides, flag contradictions, and refuse unsupported topics.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {courses.some((c) => !c.is_enrolled) && (
            <button type="button" onClick={testUnenrolledGuard} className="btn-secondary text-xs">
              <Lock className="h-3.5 w-3.5 text-amber-400" /> Test Access Guard
            </button>
          )}
          <button type="button" onClick={startNewSession} className="btn-secondary text-xs">
            <MessageSquarePlus className="h-3.5 w-3.5" /> New Thread
          </button>
        </div>
      </div>

      {/* Scope Selector Bar */}
      <div className="glass-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Layers className="h-3.5 w-3.5 text-indigo-400" /> Query Scope:
            </span>
            {courses.map((c) => {
              const active = selectedIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleCourse(c.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                    !c.is_enrolled
                      ? 'border-amber-500/30 bg-amber-500/10 text-amber-300/90'
                      : active
                      ? 'border-indigo-400 bg-indigo-500/25 text-white'
                      : 'border-slate-700 bg-navy-950 text-slate-400 hover:border-slate-500'
                  }`}
                >
                  {!c.is_enrolled && <Lock className="h-3 w-3" />}
                  {c.code} · {c.name}
                </button>
              );
            })}
          </div>
          <span className="text-xs text-slate-400">
            Select multiple enrolled courses for cross-subject questions
          </span>
        </div>
      </div>

      <ErrorBanner message={error} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Main Answer Stream */}
        <div className="space-y-5 xl:col-span-9">
          {/* Quick Query Box */}
          <div className="glass-card p-4 space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAsk();
              }}
              className="flex gap-2"
            >
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask from your uploaded slides, textbooks, or notes (e.g., Compare 3NF vs BCNF or ask a follow-up)..."
                className="input-dark flex-1"
              />
              <button type="submit" disabled={loading || !question.trim()} className="btn-primary shrink-0">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Ask
              </button>
            </form>
            <div className="flex flex-wrap gap-2">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp.label}
                  type="button"
                  onClick={() => handleAsk(qp.q)}
                  className="rounded-lg border border-slate-700/80 bg-navy-950/70 px-2.5 py-1 text-xs text-slate-300 transition hover:border-indigo-400/50 hover:text-white"
                >
                  <Sparkles className="mr-1 inline h-3 w-3 text-cyan-400" />
                  {qp.label}
                </button>
              ))}
            </div>
          </div>

          {/* Results */}
          {turns.length === 0 && !loading && (
            <div className="glass-card flex flex-col items-center justify-center px-6 py-14 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-400/25 bg-indigo-500/10 text-indigo-300">
                <FileSearch className="h-7 w-7" />
              </div>
              <h3 className="text-base font-bold text-white">Ready to verify against your uploaded syllabus</h3>
              <p className="mt-1.5 max-w-lg text-sm text-slate-400">
                Try the quick buttons above to demo grounded citations, conflicting friend notes, multi-subject OS+DBMS retrieval, and honest &quot;Not covered&quot; refusals.
              </p>
            </div>
          )}

          {turns.map((turn, idx) => {
            const r = turn.response;
            return (
              <div key={idx} className="glass-card overflow-hidden border-indigo-400/20">
                {/* Question Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/70 bg-navy-950/70 px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-indigo-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-300">
                      Turn {idx + 1}
                    </span>
                    <p className="text-sm font-semibold text-white">Q: {turn.question}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {r.used_followup_context && (
                      <span className="badge border border-cyan-400/30 bg-cyan-500/15 text-cyan-300">Follow-up Context</span>
                    )}
                    <span className="badge border border-slate-600 bg-slate-800 text-slate-300">{r.ai_mode_label}</span>
                  </div>
                </div>

                {/* NOT COVERED STATE */}
                {!r.covered ? (
                  <div className="space-y-4 p-5">
                    <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-4">
                      <div className="flex items-center gap-2 text-base font-bold text-rose-200">
                        <Ban className="h-5 w-5 text-rose-400" />
                        {r.direct_answer}
                      </div>
                      <p className="mt-2 text-sm text-slate-200">{r.detailed_explanation}</p>
                      <p className="mt-2 text-xs text-rose-200/80">{r.not_covered_reason}</p>
                    </div>
                    {r.checked_sources?.length > 0 && (
                      <div>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Sources Checked ({r.confidence?.chunks_evaluated || 0} chunks)
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {r.checked_sources.map((s) => (
                            <span key={s} className="rounded-lg border border-slate-700 bg-navy-950 px-2.5 py-1 text-xs text-slate-300">
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-5 p-5">
                    {/* Confidence & Direct Answer */}
                    <div className="rounded-xl border border-indigo-400/30 bg-indigo-500/10 p-4">
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-300">
                          <ShieldCheck className="h-4 w-4 text-emerald-400" /> Direct Grounded Answer
                        </span>
                        <span
                          className={`badge ${
                            r.confidence.level === 'Conflicted'
                              ? 'border border-amber-400/35 bg-amber-500/20 text-amber-200'
                              : r.confidence.level === 'High'
                              ? 'border border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                              : 'border border-cyan-400/30 bg-cyan-500/15 text-cyan-200'
                          }`}
                        >
                          Coverage: {r.confidence.level} ({r.confidence.score}% · {r.confidence.sources_matched} sources)
                        </span>
                      </div>
                      <p className="text-sm font-medium leading-relaxed text-white">{r.direct_answer}</p>
                    </div>

                    {/* Inline Conflicts Alert */}
                    {r.conflicts?.length > 0 && (
                      <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="flex items-center gap-2 text-sm font-bold text-amber-200">
                            <AlertTriangle className="h-4 w-4 text-amber-400" />
                            {r.conflicts.length} Contradictory Source(s) Detected — Neither Chosen Automatically
                          </p>
                          <button type="button" onClick={() => onNavigate('conflicts')} className="text-xs font-semibold text-amber-300 underline">
                            Open Conflict Inspector
                          </button>
                        </div>
                        {r.conflicts.slice(0, 3).map((cf) => (
                          <div key={cf.id} className="grid grid-cols-1 gap-2 rounded-lg border border-amber-500/25 bg-navy-950/70 p-3 md:grid-cols-2">
                            <div>
                              <p className="text-[11px] font-bold text-cyan-300">
                                {cf.source_a_doc_name} · {cf.source_a_page_label}
                              </p>
                              <p className="mt-1 text-xs text-slate-200">&ldquo;{cf.source_a_excerpt}&rdquo;</p>
                            </div>
                            <div className="border-t border-slate-700/60 pt-2 md:border-l md:border-t-0 md:pl-3 md:pt-0">
                              <p className="text-[11px] font-bold text-amber-300">
                                {cf.source_b_doc_name} · {cf.source_b_page_label}
                              </p>
                              <p className="mt-1 text-xs text-slate-200">&ldquo;{cf.source_b_excerpt}&rdquo;</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Detailed Explanation vs Synthesis */}
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                      <div className="glass-panel p-4">
                        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-300">
                          Detailed Explanation (Evidence-Backed)
                        </p>
                        <p className="text-sm leading-relaxed text-slate-200 whitespace-pre-line">{r.detailed_explanation}</p>
                      </div>
                      <div className="glass-panel p-4">
                        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-violet-300">
                          AI Explanation / Synthesis Note
                        </p>
                        <p className="text-xs leading-relaxed text-slate-300">{r.ai_explanation}</p>
                      </div>
                    </div>

                    {/* Key Definitions */}
                    {r.definitions?.length > 0 && (
                      <div>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Extracted Definitions</p>
                        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                          {r.definitions.map((def, i) => (
                            <div key={i} className="rounded-xl border border-slate-700/60 bg-navy-950/60 p-3">
                              <p className="text-xs font-bold text-indigo-300">{def.term}</p>
                              <p className="mt-1 text-xs text-slate-200">{def.definition}</p>
                              <p className="mt-1.5 font-mono text-[10px] text-slate-400">
                                {def.source_file} · {def.page_label}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Direct Evidence & Citations */}
                    <div>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Direct Evidence &amp; Clickable Citations ({r.citations?.length || 0})
                      </p>
                      <div className="space-y-2">
                        {r.citations?.map((cit, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => onInspectSource(cit)}
                            className="w-full rounded-xl border border-slate-700/70 bg-navy-950/70 p-3 text-left transition hover:border-indigo-400/60 hover:bg-indigo-500/10"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <BookOpen className="h-3.5 w-3.5 text-indigo-300" />
                                <span className="text-xs font-bold text-white">{cit.source_file}</span>
                                <span className="badge border border-cyan-400/30 bg-cyan-500/15 font-mono text-cyan-200">
                                  <MapPin className="h-3 w-3" /> {cit.page_label}
                                </span>
                                <DocTypeBadge type={cit.doc_type} />
                                {cit.course_code && (
                                  <span className="font-mono text-[10px] text-slate-400">{cit.course_code}</span>
                                )}
                              </div>
                              <span className="font-mono text-[11px] text-emerald-300">
                                Match {(cit.relevance_score * 100).toFixed(0)}%
                              </span>
                            </div>
                            <p className="mt-1.5 line-clamp-2 text-xs text-slate-300">&ldquo;{cit.excerpt}&rdquo;</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* History Sidebar */}
        <div className="xl:col-span-3">
          <div className="glass-card p-4 space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-bold text-white">
              <History className="h-4 w-4 text-indigo-400" /> Recent Threads
            </h3>
            {sessions.length === 0 ? (
              <p className="text-xs text-slate-400">Your grounded Q&amp;A threads will persist here across reloads.</p>
            ) : (
              <div className="space-y-2">
                {sessions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => openSession(s.id)}
                    className={`w-full rounded-xl border px-3 py-2.5 text-left transition ${
                      sessionId === s.id
                        ? 'border-indigo-400/60 bg-indigo-500/15 text-white'
                        : 'border-slate-700/60 bg-navy-950/60 text-slate-300 hover:border-indigo-400/35'
                    }`}
                  >
                    <p className="truncate text-xs font-medium">{s.title}</p>
                    <p className="mt-0.5 text-[10px] text-slate-400">{s.message_count} messages</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
