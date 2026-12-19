import React, { useEffect, useState } from 'react';
import { Target, Brain, CheckCircle2, AlertTriangle, HelpCircle } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts';
import { api } from '../api';
import { TopicStatusBadge, LoadingState, ErrorBanner } from '../components/ui';

const STATUS_COLOR = {
  strong: '#10b981',
  needs_revision: '#f59e0b',
  weak: '#f43f5e',
  not_studied: '#64748b',
};

export function WeakTopics({ courses, selectedCourseId, onSelectCourse, onRefreshAll }) {
  const enrolledCourses = courses.filter((c) => c.is_enrolled);
  const activeCourse = enrolledCourses.find((c) => c.id === selectedCourseId) || enrolledCourses[0] || null;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = (cid) => {
    if (!cid) return;
    setLoading(true);
    api
      .getCourseTopics(cid)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (activeCourse?.id) {
      if (selectedCourseId !== activeCourse.id) onSelectCourse(activeCourse.id);
      load(activeCourse.id);
    }
  }, [activeCourse?.id]);

  const setDifficulty = async (topic, selfDifficulty) => {
    try {
      const res = await api.updateTopicFeedback({
        course_id: activeCourse.id,
        topic,
        self_difficulty: selfDifficulty,
      });
      setData(res.performance);
      onRefreshAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const chartData = data
    ? [
        { name: 'Strong', count: data.summary.strong, key: 'strong' },
        { name: 'Needs Revision', count: data.summary.needs_revision, key: 'needs_revision' },
        { name: 'Weak', count: data.summary.weak, key: 'weak' },
        { name: 'Not Studied', count: data.summary.not_studied, key: 'not_studied' },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Weak Topic Mastery Engine</h1>
          <p className="text-sm text-slate-400">
            Categorizes every syllabus topic using quiz accuracy, incorrect attempts, self-reported difficulty, and study completion.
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

      {loading || !data ? (
        <LoadingState label="Computing topic mastery matrix..." />
      ) : (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="glass-card border-emerald-400/25 p-4">
              <div className="flex items-center justify-between text-emerald-300">
                <span className="text-xs font-semibold uppercase">Strong</span>
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <p className="mt-2 text-3xl font-bold text-white">{data.summary.strong}</p>
            </div>
            <div className="glass-card border-amber-400/25 p-4">
              <div className="flex items-center justify-between text-amber-300">
                <span className="text-xs font-semibold uppercase">Needs Revision</span>
                <Target className="h-4 w-4" />
              </div>
              <p className="mt-2 text-3xl font-bold text-white">{data.summary.needs_revision}</p>
            </div>
            <div className="glass-card border-rose-400/25 p-4">
              <div className="flex items-center justify-between text-rose-300">
                <span className="text-xs font-semibold uppercase">Weak</span>
                <AlertTriangle className="h-4 w-4" />
              </div>
              <p className="mt-2 text-3xl font-bold text-white">{data.summary.weak}</p>
            </div>
            <div className="glass-card border-slate-500/30 p-4">
              <div className="flex items-center justify-between text-slate-300">
                <span className="text-xs font-semibold uppercase">Not Studied</span>
                <HelpCircle className="h-4 w-4" />
              </div>
              <p className="mt-2 text-3xl font-bold text-white">{data.summary.not_studied}</p>
            </div>
          </div>

          {/* Chart */}
          <div className="glass-card p-5">
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-white">
              <Brain className="h-4 w-4 text-indigo-400" /> Mastery Distribution — {activeCourse?.code}
            </h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="name" stroke="#cbd5e1" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0b1224', borderColor: '#334155', borderRadius: 12, fontSize: 12 }}
                  />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                    {chartData.map((d) => (
                      <Cell key={d.key} fill={STATUS_COLOR[d.key]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Matrix Table */}
          <div className="glass-card overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-slate-700/70 bg-navy-950/70 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Topic</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Quiz Accuracy</th>
                  <th className="px-4 py-3.5">Past Paper Qs</th>
                  <th className="px-4 py-3.5">Material Chunks</th>
                  <th className="px-4 py-3.5">Self Feedback</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {data.topics.map((t) => (
                  <tr key={t.id} className="transition hover:bg-indigo-500/5">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-white">{t.topic}</p>
                      <p className="text-xs text-slate-400">{t.unit}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <TopicStatusBadge status={t.status} />
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-200">
                      {t.total_attempts > 0 ? `${t.accuracy}% (${t.correct_count}/${t.total_attempts})` : 'No quiz yet'}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-emerald-300">{t.past_paper_frequency}</td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-300">{t.material_mentions}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDifficulty(t.topic, 0)}
                          className={`rounded-lg border px-2 py-1 text-[11px] transition ${
                            t.self_reported_difficulty === 0
                              ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                              : 'border-slate-700 text-slate-400 hover:text-white'
                          }`}
                        >
                          OK
                        </button>
                        <button
                          type="button"
                          onClick={() => setDifficulty(t.topic, 3)}
                          className={`rounded-lg border px-2 py-1 text-[11px] transition ${
                            t.self_reported_difficulty >= 2
                              ? 'border-rose-400/50 bg-rose-500/15 text-rose-300'
                              : 'border-slate-700 text-slate-400 hover:text-white'
                          }`}
                        >
                          Hard
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
