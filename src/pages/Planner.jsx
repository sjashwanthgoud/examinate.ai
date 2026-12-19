import React, { useEffect, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  RefreshCw,
  BookOpen,
  Sparkles,
  Target,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { api } from '../api';
import { ErrorBanner, SuccessToast, LoadingState, EmptyState, EvidenceBasisBadge, ProgressRing } from '../components/ui';

export function Planner({ courses, selectedCourseId, onSelectCourse, onRefreshAll, onInspectSource }) {
  const enrolledCourses = courses.filter((c) => c.is_enrolled);
  const activeCourse = enrolledCourses.find((c) => c.id === selectedCourseId) || enrolledCourses[0] || null;

  const [plan, setPlan] = useState(null);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [expandedTask, setExpandedTask] = useState(null);

  const [form, setForm] = useState({
    exam_date: '',
    hours_per_day: 4,
    prep_level: 'intermediate',
    completed_topics: [],
    difficult_topics: [],
  });

  const loadPlanAndTopics = async (courseId) => {
    if (!courseId) return;
    setLoading(true);
    setError('');
    try {
      const [planRes, topRes] = await Promise.all([api.getPlan(courseId), api.getCourseTopics(courseId)]);
      setPlan(planRes.plan);
      setTopics(topRes.topics || []);
      const cDate = planRes.plan?.exam_date || planRes.course?.exam_date || new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
      setForm({
        exam_date: cDate,
        hours_per_day: planRes.plan?.hours_per_day || 4,
        prep_level: planRes.plan?.prep_level || 'intermediate',
        completed_topics: planRes.plan?.completed_topics || [],
        difficult_topics: planRes.plan?.difficult_topics || [],
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeCourse?.id) {
      if (selectedCourseId !== activeCourse.id) onSelectCourse(activeCourse.id);
      loadPlanAndTopics(activeCourse.id);
    }
  }, [activeCourse?.id]);

  const toggleTopicChip = (field, topic) => {
    setForm((prev) => {
      const exists = prev[field].includes(topic);
      return {
        ...prev,
        [field]: exists ? prev[field].filter((t) => t !== topic) : [...prev[field], topic],
      };
    });
  };

  const handleGenerate = async (e) => {
    if (e) e.preventDefault();
    if (!activeCourse) return;
    setGenerating(true);
    setError('');
    setToast('');
    try {
      const res = await api.generatePlan({
        course_id: activeCourse.id,
        ...form,
      });
      setPlan(res.plan);
      setToast(`Generated personalized 5-day revision schedule for ${activeCourse.code}!`);
      onRefreshAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleTask = async (task) => {
    try {
      const res = await api.toggleTask(task.id, !task.is_completed);
      setPlan(res.plan);
      onRefreshAll();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Five-Day Smart Revision Planner</h1>
          <p className="text-sm text-slate-400">
            Prioritizes actual past-paper frequency, lecture weight, quiz performance, and your weak areas.
          </p>
        </div>
        <select
          value={activeCourse?.id || ''}
          onChange={(e) => onSelectCourse(e.target.value)}
          className="input-dark w-auto min-w-[240px]"
        >
          {enrolledCourses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} · {c.name}
            </option>
          ))}
        </select>
      </div>

      <ErrorBanner message={error} />
      <SuccessToast message={toast} onClose={() => setToast('')} />

      {plan?.needs_refresh && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <RefreshCw className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <p className="text-sm font-bold text-amber-200">Quiz Performance Changed</p>
              <p className="text-xs text-amber-100/80">{plan.refresh_reason}</p>
            </div>
          </div>
          <button type="button" onClick={handleGenerate} disabled={generating} className="btn-primary shrink-0">
            <RefreshCw className={`h-4 w-4 ${generating ? 'animate-spin' : ''}`} />
            Adapt 5-Day Plan
          </button>
        </div>
      )}

      {/* Generator Controls */}
      <form onSubmit={handleGenerate} className="glass-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">Customize Your Exam Schedule</h2>
          {plan && (
            <div className="flex items-center gap-3">
              <ProgressRing value={plan.completion_pct} size={52} stroke={5} color="#22d3ee" />
              <div className="text-xs">
                <p className="font-bold text-white">{plan.completed_tasks}/{plan.total_tasks} Tasks Done</p>
                <p className="text-slate-400">{plan.hours_per_day}h/day · {plan.prep_level}</p>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">Exam Date</label>
            <input
              type="date"
              value={form.exam_date}
              onChange={(e) => setForm({ ...form, exam_date: e.target.value })}
              className="input-dark"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">Available Study Hours / Day</label>
            <input
              type="number"
              min="1"
              max="14"
              step="0.5"
              value={form.hours_per_day}
              onChange={(e) => setForm({ ...form, hours_per_day: Number(e.target.value) })}
              className="input-dark"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">Current Preparation Level</label>
            <select
              value={form.prep_level}
              onChange={(e) => setForm({ ...form, prep_level: e.target.value })}
              className="input-dark"
            >
              <option value="beginner">Beginner (Just starting)</option>
              <option value="intermediate">Intermediate (Some units read)</option>
              <option value="advanced">Advanced (Mostly revision)</option>
            </select>
          </div>
        </div>

        {topics.length > 0 && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <p className="mb-1.5 text-xs font-medium text-emerald-300">Topics Already Completed</p>
              <div className="flex flex-wrap gap-1.5">
                {topics.map((t) => {
                  const active = form.completed_topics.includes(t.topic);
                  return (
                    <button
                      key={`comp-${t.topic}`}
                      type="button"
                      onClick={() => toggleTopicChip('completed_topics', t.topic)}
                      className={`rounded-lg border px-2.5 py-1 text-xs transition ${
                        active
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                          : 'border-slate-700 bg-navy-950 text-slate-400 hover:border-slate-500'
                      }`}
                    >
                      {t.topic}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-medium text-rose-300">Topics You Find Difficult</p>
              <div className="flex flex-wrap gap-1.5">
                {topics.map((t) => {
                  const active = form.difficult_topics.includes(t.topic);
                  return (
                    <button
                      key={`diff-${t.topic}`}
                      type="button"
                      onClick={() => toggleTopicChip('difficult_topics', t.topic)}
                      className={`rounded-lg border px-2.5 py-1 text-xs transition ${
                        active
                          ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                          : 'border-slate-700 bg-navy-950 text-slate-400 hover:border-slate-500'
                      }`}
                    >
                      {t.topic}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-slate-400">
            Badges distinguish <strong className="text-emerald-300">Actual Past Paper</strong> frequency from{' '}
            <strong className="text-indigo-300">Predicted from Slides/Notes</strong>.
          </p>
          <button type="submit" disabled={generating || !activeCourse} className="btn-primary">
            <Sparkles className="h-4 w-4" />
            {generating ? 'Building Plan...' : plan ? 'Regenerate 5-Day Plan' : 'Generate 5-Day Plan'}
          </button>
        </div>
      </form>

      {/* Schedule Days */}
      {loading ? (
        <LoadingState label="Loading your 5-day revision plan..." />
      ) : !plan ? (
        <EmptyState
          icon={CalendarClock}
          title="No revision plan generated yet"
          description="Fill in your hours and weak topics above, then click Generate 5-Day Plan."
        />
      ) : (
        <div className="space-y-5">
          <div className="rounded-xl border border-indigo-400/20 bg-indigo-500/10 px-4 py-3 text-xs text-indigo-100">
            {plan.rationale}
          </div>

          {plan.days.map((day) => (
            <div key={day.day_number} className="glass-card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/70 bg-navy-950/70 px-5 py-4">
                <div>
                  <h3 className="text-base font-bold text-white">{day.title}</h3>
                  <p className="text-xs text-slate-400">{day.theme}</p>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-3 py-1 text-slate-200">
                    <Clock className="h-3.5 w-3.5 text-cyan-400" />
                    {(day.total_minutes / 60).toFixed(1)} hrs ({day.total_minutes}m)
                  </span>
                  <span className="badge border border-emerald-400/30 bg-emerald-500/15 text-emerald-300">
                    {day.completed_count}/{day.total_count} Done
                  </span>
                </div>
              </div>

              <div className="divide-y divide-slate-800/80">
                {day.tasks.map((task) => {
                  const isOpen = expandedTask === task.id;
                  return (
                    <div key={task.id} className="px-5 py-4 transition hover:bg-indigo-500/5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => handleToggleTask(task)}
                            className="mt-0.5 shrink-0 transition hover:scale-110"
                            title={task.is_completed ? 'Mark pending' : 'Mark completed'}
                          >
                            {task.is_completed ? (
                              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                            ) : (
                              <Circle className="h-5 w-5 text-slate-500" />
                            )}
                          </button>
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`text-sm font-semibold ${
                                  task.is_completed ? 'text-slate-400 line-through' : 'text-white'
                                }`}
                              >
                                {task.title}
                              </span>
                              <EvidenceBasisBadge basis={task.evidence_basis} pastPaperCount={task.past_paper_count} />
                            </div>
                            <p className="text-xs text-slate-300">{task.description}</p>
                            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3" /> {task.estimated_minutes} min
                              </span>
                              <span>Priority {task.priority_score}</span>
                              <span>Topic: {task.topic}</span>
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setExpandedTask(isOpen ? null : task.id)}
                          className="btn-secondary shrink-0 px-2.5 py-1.5 text-xs"
                        >
                          {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                          Details
                        </button>
                      </div>

                      {isOpen && (
                        <div className="mt-4 ml-8 space-y-3 rounded-xl border border-slate-700/70 bg-navy-950/70 p-4 text-xs">
                          <div className="flex items-start gap-2 text-emerald-200">
                            <Target className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            <span>
                              <strong>Revision Checkpoint:</strong> {task.checkpoint}
                            </span>
                          </div>

                          {task.material_refs?.length > 0 && (
                            <div>
                              <p className="mb-1.5 font-semibold text-slate-400">Referenced Study Materials:</p>
                              <div className="flex flex-wrap gap-2">
                                {task.material_refs.map((ref, idx) => (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => onInspectSource(ref)}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-1 text-cyan-200 transition hover:bg-cyan-500/20"
                                  >
                                    <BookOpen className="h-3 w-3" />
                                    {ref.source_file} · {ref.page_label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {task.definitions?.length > 0 && (
                            <div>
                              <p className="mb-1 font-semibold text-slate-400">Key Definitions:</p>
                              <ul className="space-y-1.5 text-slate-200">
                                {task.definitions.map((d, idx) => (
                                  <li key={idx} className="rounded-lg bg-navy-900 p-2">
                                    <strong className="text-indigo-300">{d.term}:</strong> {d.definition}{' '}
                                    <span className="font-mono text-[10px] text-slate-400">({d.source})</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {task.practice_questions?.length > 0 && (
                            <div>
                              <p className="mb-1 font-semibold text-slate-400">Actual Past-Paper Practice Questions:</p>
                              <ul className="space-y-1.5 text-slate-200">
                                {task.practice_questions.map((pq, idx) => (
                                  <li key={idx} className="rounded-lg bg-navy-900 p-2">
                                    {pq.text}{' '}
                                    <span className="font-mono text-[10px] text-emerald-300">[{pq.source}]</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
