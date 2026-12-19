import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  FolderOpen,
  Brain,
  CalendarClock,
  BarChart3,
  GraduationCap,
  AlertTriangle,
  Target,
  Cpu,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import { api } from './api';
import { LoadingState, ErrorBanner } from './components/ui';
import { SourceViewerModal } from './components/SourceViewerModal';
import { ConfigModal } from './components/ConfigModal';
import { Dashboard } from './pages/Dashboard';
import { Materials } from './pages/Materials';
import { AskAI } from './pages/AskAI';
import { Planner } from './pages/Planner';
import { PaperAnalyzer } from './pages/PaperAnalyzer';
import { QuizLab } from './pages/QuizLab';
import { Conflicts } from './pages/Conflicts';
import { WeakTopics } from './pages/WeakTopics';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'ask', label: 'Ask Grounded AI', icon: Brain, badge: 'RAG' },
  { id: 'planner', label: '5-Day Planner', icon: CalendarClock },
  { id: 'materials', label: 'Materials & Courses', icon: FolderOpen },
  { id: 'papers', label: 'Paper Analyzer', icon: BarChart3 },
  { id: 'conflicts', label: 'Conflict Detector', icon: AlertTriangle },
  { id: 'quiz', label: 'Quiz Lab', icon: GraduationCap },
  { id: 'topics', label: 'Weak Topics', icon: Target },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboard, setDashboard] = useState(null);
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sourceTarget, setSourceTarget] = useState(null);
  const [configOpen, setConfigOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const loadAll = async () => {
    setError('');
    try {
      const [dashRes, crsRes] = await Promise.all([api.getDashboard(), api.getCourses()]);
      setDashboard(dashRes);
      setCourses(crsRes.courses || []);
      if (!selectedCourseId && crsRes.courses?.length) {
        const firstEnrolled = crsRes.courses.find((c) => c.is_enrolled) || crsRes.courses[0];
        setSelectedCourseId(firstEnrolled.id);
      }
    } catch (err) {
      setError(`Could not connect to EXAMMATE AI backend: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const navigate = (tab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex items-center gap-3 px-5 py-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-400 text-white shadow-lg shadow-indigo-500/30">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <p className="text-base font-extrabold tracking-tight text-white">EXAMMATE AI</p>
          <p className="text-[11px] font-medium text-cyan-300/90">5 Days Before the Exam</p>
        </div>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 space-y-1 px-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const conflictCount = item.id === 'conflicts' ? dashboard?.stats?.open_conflicts || 0 : 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              className={`flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                active
                  ? 'bg-gradient-to-r from-indigo-500/25 to-cyan-500/10 text-white border border-indigo-400/35 shadow-sm'
                  : 'text-slate-400 hover:bg-navy-800/70 hover:text-slate-100 border border-transparent'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className={`h-4 w-4 ${active ? 'text-cyan-300' : 'text-slate-400'}`} />
                {item.label}
              </span>
              {conflictCount > 0 && (
                <span className="rounded-full bg-rose-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-300">
                  {conflictCount}
                </span>
              )}
              {item.badge && !conflictCount && (
                <span className="rounded-md bg-indigo-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-300">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom AI Status Card */}
      <div className="p-4">
        <button
          type="button"
          onClick={() => setConfigOpen(true)}
          className="w-full rounded-xl border border-indigo-400/20 bg-navy-950/80 p-3.5 text-left transition hover:border-indigo-400/50"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-white">
            <span
              className={`h-2 w-2 rounded-full ${
                dashboard?.ai_status?.gemini_configured ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            <span className="truncate">{dashboard?.ai_status?.gemini_configured ? 'Gemini Live RAG' : 'Local Grounded Mode'}</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            {dashboard?.ai_status?.gemini_configured
              ? 'Backend key active · Real LLM'
              : 'No LLM key · Click for setup'}
          </p>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-transparent text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-slate-800/80 bg-navy-950/85 backdrop-blur-xl lg:block">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 h-full w-64 border-r border-slate-800 bg-navy-950">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-3 top-5 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-800/80 bg-navy-950/75 px-4 py-3 backdrop-blur-xl md:px-7">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-300 hover:bg-navy-800 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs font-medium text-slate-400">
                MIC Club · SNIST · <span className="text-indigo-300">EPOCH ZERO Hackathon</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {dashboard?.upcoming_exam && (
              <span className="hidden rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-200 md:inline-flex">
                {dashboard.upcoming_exam.code} Exam in {dashboard.upcoming_exam.days_remaining}d
              </span>
            )}
            <button
              type="button"
              onClick={() => setConfigOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-navy-900 px-3 py-1 text-xs font-medium text-slate-200 transition hover:border-indigo-400/50"
            >
              <Cpu className="h-3.5 w-3.5 text-indigo-300" />
              {dashboard?.ai_status?.gemini_configured ? 'Gemini Live' : 'AI Config'}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-7">
          {error && <div className="mb-5"><ErrorBanner message={error} onRetry={loadAll} /></div>}

          {loading ? (
            <LoadingState label="Connecting to EXAMMATE AI workspace..." />
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <Dashboard data={dashboard} onNavigate={navigate} onSelectCourse={setSelectedCourseId} />
              )}
              {activeTab === 'materials' && (
                <Materials
                  courses={courses}
                  selectedCourseId={selectedCourseId}
                  onSelectCourse={setSelectedCourseId}
                  onRefreshAll={loadAll}
                  onInspectSource={setSourceTarget}
                />
              )}
              {activeTab === 'ask' && (
                <AskAI courses={courses} onInspectSource={setSourceTarget} onNavigate={navigate} />
              )}
              {activeTab === 'planner' && (
                <Planner
                  courses={courses}
                  selectedCourseId={selectedCourseId}
                  onSelectCourse={setSelectedCourseId}
                  onRefreshAll={loadAll}
                  onInspectSource={setSourceTarget}
                />
              )}
              {activeTab === 'papers' && (
                <PaperAnalyzer
                  courses={courses}
                  selectedCourseId={selectedCourseId}
                  onSelectCourse={setSelectedCourseId}
                />
              )}
              {activeTab === 'conflicts' && (
                <Conflicts courses={courses} onInspectSource={setSourceTarget} onRefreshAll={loadAll} />
              )}
              {activeTab === 'quiz' && (
                <QuizLab
                  courses={courses}
                  selectedCourseId={selectedCourseId}
                  onSelectCourse={setSelectedCourseId}
                  onRefreshAll={loadAll}
                  onInspectSource={setSourceTarget}
                  onNavigate={navigate}
                />
              )}
              {activeTab === 'topics' && (
                <WeakTopics
                  courses={courses}
                  selectedCourseId={selectedCourseId}
                  onSelectCourse={setSelectedCourseId}
                  onRefreshAll={loadAll}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Modals */}
      <SourceViewerModal target={sourceTarget} onClose={() => setSourceTarget(null)} />
      <ConfigModal open={configOpen} onClose={() => setConfigOpen(false)} />
    </div>
  );
}
