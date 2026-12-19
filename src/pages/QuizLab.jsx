import React, { useEffect, useState } from 'react';
import { GraduationCap, Sparkles, CheckCircle2, XCircle, BookOpen, RefreshCw, Loader2, ArrowRight } from 'lucide-react';
import { api } from '../api';
import { ErrorBanner, SuccessToast } from '../components/ui';

export function QuizLab({ courses, selectedCourseId, onSelectCourse, onRefreshAll, onInspectSource, onNavigate }) {
  const enrolledCourses = courses.filter((c) => c.is_enrolled);
  const activeCourse = enrolledCourses.find((c) => c.id === selectedCourseId) || enrolledCourses[0] || null;

  const [config, setConfig] = useState({ question_count: 6, difficulty: 'Mixed' });
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [attempt, setAttempt] = useState(null);
  const [history, setHistory] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const loadHistory = (courseId) => {
    if (!courseId) return;
    api.getQuizzes(courseId).then((res) => setHistory(res.attempts || [])).catch(() => {});
  };

  useEffect(() => {
    if (activeCourse?.id) {
      if (selectedCourseId !== activeCourse.id) onSelectCourse(activeCourse.id);
      loadHistory(activeCourse.id);
      setActiveQuiz(null);
      setAttempt(null);
      setAnswers({});
    }
  }, [activeCourse?.id]);

  const handleGenerate = async () => {
    if (!activeCourse) return;
    setGenerating(true);
    setError('');
    setToast('');
    setAttempt(null);
    setAnswers({});
    try {
      const res = await api.generateQuiz({
        course_id: activeCourse.id,
        question_count: config.question_count,
        difficulty: config.difficulty,
      });
      setActiveQuiz(res.quiz);
      setToast(`Generated ${res.quiz.question_count} grounded question(s) exclusively from ${activeCourse.code} materials.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!activeQuiz) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await api.submitQuiz(activeQuiz.id, answers);
      setAttempt(res.attempt);
      setToast(`Graded! Score: ${res.attempt.score}/${res.attempt.total} (${res.attempt.accuracy}%). Weak topic matrix & planner updated.`);
      loadHistory(activeCourse.id);
      onRefreshAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Grounded AI Quiz Lab</h1>
          <p className="text-sm text-slate-400">
            Generates MCQs, short-answer, and conceptual questions strictly from uploaded material. Results automatically update weak topics and your 5-day plan.
          </p>
        </div>
        <select value={activeCourse?.id || ''} onChange={(e) => onSelectCourse(e.target.value)} className="input-dark w-auto">
          {enrolledCourses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} · {c.name}
            </option>
          ))}
        </select>
      </div>

      <ErrorBanner message={error} />
      <SuccessToast message={toast} onClose={() => setToast('')} />

      {/* Generator Card */}
      <div className="glass-card p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">Number of Questions</label>
              <select
                value={config.question_count}
                onChange={(e) => setConfig({ ...config, question_count: Number(e.target.value) })}
                className="input-dark"
              >
                <option value={4}>4 Questions (Quick Drill)</option>
                <option value={6}>6 Questions (Standard Mix)</option>
                <option value={8}>8 Questions (Deep Check)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">Difficulty Level</label>
              <select
                value={config.difficulty}
                onChange={(e) => setConfig({ ...config, difficulty: e.target.value })}
                className="input-dark"
              >
                <option value="Mixed">Mixed (Easy / Medium / Hard)</option>
                <option value="Easy">Easy (Definitions &amp; Recall)</option>
                <option value="Medium">Medium (Application)</option>
                <option value="Hard">Hard (Conceptual &amp; Analysis)</option>
              </select>
            </div>
          </div>
          <button type="button" onClick={handleGenerate} disabled={generating || !activeCourse} className="btn-primary shrink-0">
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Generate Grounded Quiz
          </button>
        </div>
      </div>

      {/* Active Quiz */}
      {activeQuiz && !attempt && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <h2 className="text-lg font-bold text-white">{activeQuiz.title}</h2>
            <span className="badge border border-indigo-400/30 bg-indigo-500/15 text-indigo-200">
              Source: {activeQuiz.generation_mode === 'gemini' ? 'Gemini Grounded' : 'Local Chunk Extraction'}
            </span>
          </div>

          {activeQuiz.questions.map((q, idx) => (
            <div key={q.id} className="glass-card p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-500/20 font-mono text-xs font-bold text-indigo-300">
                    {idx + 1}
                  </span>
                  <span className="badge bg-slate-800 text-slate-200 uppercase">{q.type.replace('_', ' ')}</span>
                  <span className="badge border border-cyan-400/25 bg-cyan-500/10 text-cyan-300">{q.topic}</span>
                </div>
                <span className="text-xs text-slate-400">{q.difficulty}</span>
              </div>
              <p className="text-sm font-medium text-white">{q.question}</p>

              {q.type === 'mcq' ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {q.options.map((opt) => {
                    const checked = answers[q.id] === opt;
                    return (
                      <label
                        key={opt}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm transition ${
                          checked
                            ? 'border-indigo-400 bg-indigo-500/20 text-white'
                            : 'border-slate-700/80 bg-navy-950/70 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          value={opt}
                          checked={checked}
                          onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                          className="accent-indigo-500"
                        />
                        {opt}
                      </label>
                    );
                  })}
                </div>
              ) : (
                <textarea
                  rows={3}
                  value={answers[q.id] || ''}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder="Write your concise exam answer based on course material..."
                  className="input-dark"
                />
              )}
            </div>
          ))}

          <div className="flex justify-end">
            <button type="submit" disabled={submitting} className="btn-primary px-6">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <GraduationCap className="h-4 w-4" />}
              Submit &amp; Evaluate Quiz
            </button>
          </div>
        </form>
      )}

      {/* Results Breakdown */}
      {attempt && (
        <div className="space-y-5">
          <div className="glass-card border-indigo-400/35 bg-gradient-to-r from-indigo-950/80 to-navy-900 p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300">Evaluation Complete</p>
                <h2 className="mt-1 text-3xl font-extrabold text-white">
                  {attempt.score} / {attempt.total} ({attempt.accuracy}%)
                </h2>
                <p className="mt-1 text-xs text-slate-300">
                  {attempt.weak_topics_flagged?.length
                    ? `Weak topics flagged: ${attempt.weak_topics_flagged.join(', ')}`
                    : 'Great recall across all tested topics!'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => onNavigate('planner')} className="btn-primary">
                  <RefreshCw className="h-4 w-4" /> Update 5-Day Plan
                </button>
                <button type="button" onClick={() => onNavigate('topics')} className="btn-secondary">
                  Weak Topics <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {attempt.results.map((r, i) => (
              <div
                key={r.question_id}
                className={`glass-card border p-5 space-y-2.5 ${
                  r.is_correct ? 'border-emerald-400/30' : 'border-rose-400/30'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    {r.is_correct ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                    ) : (
                      <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                    )}
                    <div>
                      <p className="text-sm font-semibold text-white">
                        Q{i + 1}. {r.question}
                      </p>
                      <p className={`mt-1 text-xs ${r.is_correct ? 'text-emerald-300' : 'text-rose-300'}`}>{r.feedback}</p>
                    </div>
                  </div>
                  <span className="badge bg-slate-800 text-slate-300 shrink-0">{r.topic}</span>
                </div>

                <div className="rounded-xl bg-navy-950/70 p-3 text-xs text-slate-200 space-y-1.5">
                  <p>
                    <strong className="text-indigo-300">Source Explanation:</strong> {r.explanation}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      onInspectSource({
                        document_id: r.document_id,
                        source_file: r.source_file,
                        page_label: r.page_label,
                        excerpt: r.explanation,
                      })
                    }
                    className="inline-flex items-center gap-1.5 font-mono text-[11px] text-cyan-300 hover:underline"
                  >
                    <BookOpen className="h-3 w-3" /> {r.source_file} · {r.page_label}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Past Attempts */}
      {history.length > 0 && (
        <div className="glass-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-white">Recent Quiz Attempts ({history.length})</h3>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {history.slice(0, 6).map((h) => (
              <div key={h.id} className="rounded-xl border border-slate-700/60 bg-navy-950/60 p-3.5">
                <p className="truncate text-xs font-semibold text-white">{h.quiz_title}</p>
                <p className="mt-1 text-xl font-bold text-cyan-300">{h.accuracy}%</p>
                <p className="text-[11px] text-slate-400">
                  {h.score}/{h.total} correct · {h.course_code}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
