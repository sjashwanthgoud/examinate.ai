import React from 'react';
import {
  CalendarClock,
  BookOpen,
  FileCheck2,
  AlertTriangle,
  Sparkles,
  TrendingUp,
  ArrowRight,
  CheckCircle2,
  Circle,
  Lock,
  Brain,
  RefreshCw,
} from 'lucide-react';
import { StatCard, ProgressRing, DocTypeBadge, TopicStatusBadge, EmptyState } from '../components/ui';

export function Dashboard({ data, onNavigate, onSelectCourse }) {
  if (!data) return null;
  const { stats, upcoming_exam, courses, weak_topics, important_topics, today_schedule, recent_documents, needs_refresh_plans } = data;

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="glass-card relative overflow-hidden border-indigo-400/25 bg-gradient-to-r from-indigo-950/90 via-navy-900/95 to-cyan-950/70 p-6 md:p-7">
        <div className="absolute -right-12 -top-12 h-56 w-56 rounded-full bg-indigo-500/15 blur-3xl pointer-events-none" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-200">
              <Sparkles className="h-3.5 w-3.5" />
              EPOCH ZERO · Problem 3.1 · Five Days Before the Exam
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white md:text-3xl">
              Study strictly from your college material. Zero guesswork.
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {upcoming_exam ? (
                <>
                  Next exam: <strong className="text-white">{upcoming_exam.code} — {upcoming_exam.name}</strong> in{' '}
                  <strong className="text-cyan-300">{upcoming_exam.days_remaining} day(s)</strong>. Every answer cites exact slides/pages, flags contradictory notes, and adapts your 5-day revision plan.
                </>
              ) : (
                'Create a course and upload your lecture slides, textbooks, notes, and past papers to start grounded revision.'
              )}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" onClick={() => onNavigate('ask')} className="btn-primary">
                <Brain className="h-4 w-4" /> Ask Grounded AI
              </button>
              <button type="button" onClick={() => onNavigate('planner')} className="btn-secondary">
                <CalendarClock className="h-4 w-4" /> Open 5-Day Plan
              </button>
              <button type="button" onClick={() => onNavigate('conflicts')} className="btn-secondary">
                <AlertTriangle className="h-4 w-4 text-amber-400" /> Review {stats.open_conflicts} Conflicts
              </button>
            </div>
          </div>

          <div className="flex items-center gap-5 rounded-2xl border border-indigo-400/20 bg-navy-950/70 px-5 py-4 shrink-0">
            <ProgressRing value={stats.revision_completion_pct} size={82} stroke={8} color="#22d3ee" />
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">5-Day Readiness</p>
              <p className="mt-1 text-lg font-bold text-white">{stats.revision_completion_pct}% Complete</p>
              <p className="text-xs text-slate-400">
                {upcoming_exam ? `${upcoming_exam.days_remaining} days left · ${upcoming_exam.code}` : 'No exam scheduled'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Plan refresh alert after quiz */}
      {needs_refresh_plans?.length > 0 && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <RefreshCw className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <p className="text-sm font-semibold text-amber-200">Revision plan update available</p>
              <p className="text-xs text-amber-100/80">{needs_refresh_plans[0].refresh_reason}</p>
            </div>
          </div>
          <button type="button" onClick={() => onNavigate('planner')} className="btn-secondary shrink-0 border-amber-400/40 text-amber-200">
            Update Plan <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={CalendarClock}
          label="Days Remaining"
          value={upcoming_exam ? `${upcoming_exam.days_remaining}d` : '—'}
          sub={upcoming_exam ? `${upcoming_exam.code} · ${upcoming_exam.exam_date}` : 'Add exam date'}
          accent="cyan"
          onClick={() => onNavigate('planner')}
        />
        <StatCard
          icon={BookOpen}
          label="Enrolled Courses"
          value={stats.enrolled_courses}
          sub={`${stats.total_courses - stats.enrolled_courses} catalog (restricted)`}
          accent="indigo"
          onClick={() => onNavigate('materials')}
        />
        <StatCard
          icon={FileCheck2}
          label="Indexed Materials"
          value={stats.total_documents}
          sub={`${stats.total_chunks} searchable RAG chunks`}
          accent="emerald"
          onClick={() => onNavigate('materials')}
        />
        <StatCard
          icon={AlertTriangle}
          label="Source Conflicts"
          value={stats.open_conflicts}
          sub={stats.open_conflicts > 0 ? 'Disagreements flagged' : 'All sources consistent'}
          accent={stats.open_conflicts > 0 ? 'rose' : 'emerald'}
          onClick={() => onNavigate('conflicts')}
        />
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Left 2 cols: Courses + Today's Schedule */}
        <div className="space-y-6 xl:col-span-2">
          {/* Enrolled Courses */}
          <div className="glass-card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-white">Courses &amp; Exam Access</h2>
              <button type="button" onClick={() => onNavigate('materials')} className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-300 hover:text-indigo-200">
                Manage Courses <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            {courses.length === 0 ? (
              <EmptyState title="No courses yet" description="Create your first subject in Materials & Courses." />
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {courses.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => {
                      if (c.is_enrolled) {
                        onSelectCourse?.(c.id);
                        onNavigate('materials');
                      }
                    }}
                    className={`group rounded-xl border p-4 transition ${
                      c.is_enrolled
                        ? 'cursor-pointer border-slate-700/70 bg-navy-950/60 hover:border-indigo-400/50'
                        : 'border-amber-500/25 bg-navy-950/40 opacity-85'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: c.color || '#6366f1' }} />
                        <span className="font-mono text-xs font-bold text-slate-300">{c.code}</span>
                      </div>
                      {c.is_enrolled ? (
                        <span className="badge border border-emerald-400/25 bg-emerald-500/15 text-emerald-300">Enrolled</span>
                      ) : (
                        <span className="badge border border-amber-400/30 bg-amber-500/15 text-amber-300">
                          <Lock className="h-3 w-3" /> Restricted
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 font-semibold text-white">{c.name}</h3>
                    <p className="mt-1 text-xs text-slate-400">
                      {c.document_count} files · {c.chunk_count} chunks · Exam {c.exam_date || 'TBD'}
                    </p>
                    <div className="mt-3">
                      <div className="mb-1 flex justify-between text-[11px] text-slate-400">
                        <span>Revision Progress</span>
                        <span className="font-semibold text-slate-200">{c.plan_completion_pct}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-500"
                          style={{ width: `${c.plan_completion_pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Today's Study Schedule (Day 1) */}
          <div className="glass-card p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-white">Today&apos;s Priority Schedule (Day 1)</h2>
                <p className="text-xs text-slate-400">Auto-prioritized from past-paper evidence, slide density &amp; weak areas</p>
              </div>
              <button type="button" onClick={() => onNavigate('planner')} className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 hover:text-cyan-200">
                Full 5-Day Plan <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            {today_schedule.length === 0 ? (
              <p className="rounded-xl border border-slate-700/60 bg-navy-950/50 p-4 text-sm text-slate-400">
                No tasks scheduled yet. Generate a personalized 5-day revision plan to populate your daily checklist.
              </p>
            ) : (
              <div className="space-y-2.5">
                {today_schedule.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-700/60 bg-navy-950/60 px-4 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {t.is_completed ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                      ) : (
                        <Circle className="h-5 w-5 shrink-0 text-slate-500" />
                      )}
                      <div className="min-w-0">
                        <p className={`truncate text-sm font-medium ${t.is_completed ? 'text-slate-400 line-through' : 'text-white'}`}>
                          {t.title}
                        </p>
                        <p className="text-xs text-slate-400">
                          {t.course_code} · {t.topic} · {t.estimated_minutes} min
                        </p>
                      </div>
                    </div>
                    {t.past_paper_count > 0 ? (
                      <span className="badge shrink-0 border border-emerald-400/25 bg-emerald-500/15 text-emerald-300">
                        {t.past_paper_count} Past Q
                      </span>
                    ) : (
                      <span className="badge shrink-0 border border-indigo-400/25 bg-indigo-500/15 text-indigo-300">
                        Predicted
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right col: Weak Topics + Important Topics + Recent Docs */}
        <div className="space-y-6">
          <div className="glass-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">Weak &amp; Needs Revision</h2>
              <button type="button" onClick={() => onNavigate('topics')} className="text-xs font-semibold text-rose-300 hover:text-rose-200">
                View Matrix
              </button>
            </div>
            {weak_topics.length === 0 ? (
              <p className="text-xs text-slate-400">No weak topics flagged yet. Take a quiz to detect gaps automatically.</p>
            ) : (
              <div className="space-y-2.5">
                {weak_topics.map((wt) => (
                  <div key={wt.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-700/60 bg-navy-950/60 px-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">{wt.topic}</p>
                      <p className="text-[11px] text-slate-400">
                        {wt.course_code} · {wt.total_attempts > 0 ? `${wt.accuracy}% quiz accuracy` : 'Self-reported difficult'}
                      </p>
                    </div>
                    <TopicStatusBadge status={wt.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-white">
                <TrendingUp className="h-4 w-4 text-cyan-400" /> High-Yield Exam Topics
              </h2>
              <button type="button" onClick={() => onNavigate('papers')} className="text-xs font-semibold text-cyan-300 hover:text-cyan-200">
                Paper Stats
              </button>
            </div>
            <div className="space-y-2.5">
              {important_topics.slice(0, 5).map((it, idx) => (
                <div key={it.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-700/60 bg-navy-950/60 px-3 py-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-indigo-500/20 font-mono text-[11px] font-bold text-indigo-300">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">{it.topic}</p>
                      <p className="text-[11px] text-slate-400">
                        {it.course_code} · {it.material_mentions} chunk(s)
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-emerald-300">
                    {it.past_paper_frequency > 0 ? `${it.past_paper_frequency}Q` : 'Slide'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card p-5">
            <h2 className="mb-3 text-sm font-bold text-white">Recent Study Files</h2>
            <div className="space-y-2">
              {recent_documents.slice(0, 5).map((d) => (
                <div key={d.id} className="flex items-center justify-between gap-2 rounded-lg bg-navy-950/50 px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-slate-100">{d.original_name}</p>
                    <p className="text-[11px] text-slate-400">
                      {d.course_code} · {d.page_count}p/s · {d.chunk_count} chunks
                    </p>
                  </div>
                  <DocTypeBadge type={d.doc_type} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
