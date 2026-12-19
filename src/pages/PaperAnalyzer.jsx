import React, { useEffect, useState } from 'react';
import { BarChart3, RefreshCw, Repeat, FileQuestion, ShieldCheck } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { api } from '../api';
import { LoadingState, ErrorBanner, EmptyState } from '../components/ui';

const PIE_COLORS = ['#6366f1', '#06b6d4', '#8b5cf6', '#10b981', '#f59e0b', '#f43f5e'];

export function PaperAnalyzer({ courses, selectedCourseId, onSelectCourse }) {
  const enrolledCourses = courses.filter((c) => c.is_enrolled);
  const activeCourse = enrolledCourses.find((c) => c.id === selectedCourseId) || enrolledCourses[0] || null;

  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [expandedTopic, setExpandedTopic] = useState(null);

  const load = (courseId) => {
    if (!courseId) return;
    setLoading(true);
    setError('');
    api
      .getPaperAnalysis(courseId)
      .then((res) => setAnalysis(res.analysis))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (activeCourse?.id) {
      if (selectedCourseId !== activeCourse.id) onSelectCourse(activeCourse.id);
      load(activeCourse.id);
    }
  }, [activeCourse?.id]);

  const handleReanalyze = async () => {
    if (!activeCourse) return;
    setAnalyzing(true);
    setError('');
    try {
      const res = await api.analyzePapers(activeCourse.id);
      setAnalysis(res.analysis);
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Previous Question Paper Analyzer</h1>
          <p className="text-sm text-slate-400">
            Actual question extraction, topic frequency, repeated question detection, and unit distribution strictly from uploaded papers.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select value={activeCourse?.id || ''} onChange={(e) => onSelectCourse(e.target.value)} className="input-dark w-auto">
            {enrolledCourses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.name}
              </option>
            ))}
          </select>
          <button type="button" onClick={handleReanalyze} disabled={analyzing} className="btn-primary shrink-0">
            <RefreshCw className={`h-4 w-4 ${analyzing ? 'animate-spin' : ''}`} />
            Re-Analyze
          </button>
        </div>
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <LoadingState label="Parsing previous examination papers..." />
      ) : !analysis || analysis.papers_analyzed === 0 ? (
        <EmptyState
          icon={FileQuestion}
          title="No previous question papers uploaded"
          description="Upload PDF/DOCX/TXT past papers in Courses & Materials (select type: Previous Question Paper) to compute real topic frequencies."
        />
      ) : (
        <div className="space-y-6">
          {/* Disclaimer + Summary KPIs */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-100">
            <span className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
              {analysis.evidence_disclaimer}
            </span>
            <span className="font-mono text-emerald-300">
              Papers: {analysis.papers_analyzed} · Questions Extracted: {analysis.total_questions} · Repeated Groups: {analysis.repeated_groups?.length || 0}
            </span>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <div className="glass-card p-5">
              <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-white">
                <BarChart3 className="h-4 w-4 text-indigo-400" /> Topic Frequency (Actual Past Papers)
              </h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analysis.topic_frequency} layout="vertical" margin={{ left: 16, right: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis type="number" stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                    <YAxis dataKey="topic" type="category" width={145} stroke="#cbd5e1" fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0b1224', borderColor: '#334155', borderRadius: 12, fontSize: 12 }}
                    />
                    <Bar dataKey="count" name="Questions" fill="#6366f1" radius={[0, 8, 8, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-card p-5">
              <h2 className="mb-4 text-base font-bold text-white">Unit-Wise Question Distribution</h2>
              <div className="h-72 w-full flex flex-col items-center justify-center sm:flex-row">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analysis.unit_distribution}
                      dataKey="count"
                      nameKey="unit"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={92}
                      paddingAngle={3}
                    >
                      {analysis.unit_distribution.map((entry, idx) => (
                        <Cell key={entry.unit} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0b1224', borderColor: '#334155', borderRadius: 12, fontSize: 12 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-1.5 sm:w-48 shrink-0">
                  {analysis.unit_distribution.map((u, idx) => (
                    <div key={u.unit} className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 text-slate-200">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
                        {u.unit}
                      </span>
                      <span className="font-mono text-slate-400">
                        {u.count}Q ({u.total_marks}M)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Repeated Questions */}
          {analysis.repeated_groups?.length > 0 && (
            <div className="glass-card p-5 space-y-4">
              <h2 className="flex items-center gap-2 text-base font-bold text-white">
                <Repeat className="h-4 w-4 text-cyan-400" /> Detected Repeated Questions ({analysis.repeated_groups.length} groups)
              </h2>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {analysis.repeated_groups.map((grp) => (
                  <div key={grp.group_id} className="rounded-xl border border-cyan-400/25 bg-navy-950/70 p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="badge border border-cyan-400/30 bg-cyan-500/15 text-cyan-200">{grp.topic}</span>
                      <span className="font-mono text-xs text-emerald-300">
                        Repeated {grp.occurrences}x across {grp.distinct_papers} paper(s)
                      </span>
                    </div>
                    <div className="space-y-2">
                      {grp.questions.map((q, i) => (
                        <div key={i} className="rounded-lg border border-slate-800 bg-navy-900/70 p-2.5 text-xs">
                          <p className="text-slate-100">{q.question_text}</p>
                          <p className="mt-1 font-mono text-[10px] text-slate-400">
                            {q.paper_name} · {q.question_number} · {q.marks}M · {q.page_label}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Important Topic Ranking with Supporting Evidence */}
          <div className="glass-card p-5 space-y-3">
            <h2 className="text-base font-bold text-white">Evidence-Backed Topic Ranking (Click to Inspect Questions)</h2>
            <div className="space-y-2.5">
              {analysis.topic_frequency.map((tf, idx) => {
                const isOpen = expandedTopic === tf.topic;
                return (
                  <div key={tf.topic} className="rounded-xl border border-slate-700/70 bg-navy-950/60 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setExpandedTopic(isOpen ? null : tf.topic)}
                      className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-indigo-500/5"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-500/20 font-mono text-xs font-bold text-indigo-300">
                          {idx + 1}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-white">{tf.topic}</p>
                          <p className="text-xs text-slate-400">
                            {tf.unit} · {tf.paper_appearances} paper(s) · {tf.total_marks} total marks
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="badge border border-emerald-400/30 bg-emerald-500/15 text-emerald-300">
                          {tf.count} Question(s)
                        </span>
                        <span className="font-mono text-xs text-indigo-300">Score {tf.importance_score}</span>
                      </div>
                    </button>
                    {isOpen && (
                      <div className="border-t border-slate-800 p-4 space-y-2">
                        {tf.questions.map((q) => (
                          <div key={q.id} className="rounded-lg bg-navy-900 p-3 text-xs">
                            <p className="text-slate-100">{q.question_text}</p>
                            <p className="mt-1 font-mono text-[10px] text-slate-400">
                              {q.paper_name} ({q.paper_year}) · {q.question_number} · {q.marks} Marks · {q.difficulty}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
