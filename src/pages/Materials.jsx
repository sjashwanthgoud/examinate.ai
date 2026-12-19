import React, { useEffect, useState, useRef } from 'react';
import {
  UploadCloud,
  Plus,
  Trash2,
  RefreshCw,
  Eye,
  Lock,
  Unlock,
  FileWarning,
  FolderPlus,
  CheckCircle2,
  Loader2,
  X,
} from 'lucide-react';
import { api } from '../api';
import { DocTypeBadge, ErrorBanner, SuccessToast, EmptyState, LoadingState } from '../components/ui';

const DOC_TYPES = [
  { value: 'slides', label: 'Lecture Slides (PPTX/PDF)' },
  { value: 'textbook', label: 'Textbook Extract (PDF/DOCX)' },
  { value: 'notes', label: 'Personal Notes' },
  { value: 'friends_notes', label: "Friend's Notes (Conflict Check)" },
  { value: 'past_paper', label: 'Previous Question Paper' },
];

export function Materials({ courses, selectedCourseId, onSelectCourse, onRefreshAll, onInspectSource }) {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [docType, setDocType] = useState('slides');
  const [sourceLabel, setSourceLabel] = useState('');
  const [showNewCourse, setShowNewCourse] = useState(false);
  const [newCourse, setNewCourse] = useState({ code: '', name: '', instructor: '', exam_date: '' });
  const fileInputRef = useRef(null);
  const replaceInputRef = useRef(null);
  const [replacingId, setReplacingId] = useState(null);

  const activeCourse = courses.find((c) => c.id === selectedCourseId) || courses[0] || null;

  const loadDocs = (courseId) => {
    if (!courseId) return setDocs([]);
    setLoading(true);
    api
      .getDocuments({ courseId })
      .then((res) => setDocs(res.documents || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (activeCourse?.id) {
      if (selectedCourseId !== activeCourse.id) onSelectCourse(activeCourse.id);
      loadDocs(activeCourse.id);
    }
  }, [activeCourse?.id]);

  const handleUploadFiles = async (fileList) => {
    const file = fileList?.[0];
    if (!file || !activeCourse) return;
    setError('');
    setToast('');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('course_id', activeCourse.id);
      fd.append('doc_type', docType);
      if (sourceLabel.trim()) fd.append('source_label', sourceLabel.trim());

      const res = await api.uploadDocument(fd);
      const cfMsg = res.conflicts_detected > 0 ? ` (${res.conflicts_detected} source conflict(s) detected in course)` : '';
      setToast(`Indexed "${res.document.original_name}" — ${res.document.page_count} page(s)/slide(s), ${res.document.chunk_count} chunks.${cfMsg}`);
      setSourceLabel('');
      loadDocs(activeCourse.id);
      onRefreshAll();
    } catch (err) {
      setError(err.message);
      loadDocs(activeCourse.id);
    } finally {
      setUploading(false);
    }
  };

  const handleReplaceFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !replacingId) return;
    setError('');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      await api.replaceDocument(replacingId, fd);
      setToast(`Replaced document with "${file.name}" and re-indexed chunks.`);
      loadDocs(activeCourse.id);
      onRefreshAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      setReplacingId(null);
      e.target.value = '';
    }
  };

  const handleDeleteDoc = async (doc) => {
    if (!window.confirm(`Delete "${doc.original_name}" and all its indexed chunks?`)) return;
    setError('');
    try {
      await api.deleteDocument(doc.id);
      setToast(`Deleted "${doc.original_name}".`);
      loadDocs(activeCourse.id);
      onRefreshAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await api.createCourse({ ...newCourse, is_enrolled: true });
      setShowNewCourse(false);
      setNewCourse({ code: '', name: '', instructor: '', exam_date: '' });
      setToast(`Created course ${res.course.code} — ${res.course.name}.`);
      onSelectCourse(res.course.id);
      onRefreshAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleEnroll = async (course) => {
    try {
      await api.updateCourse(course.id, { is_enrolled: !course.is_enrolled });
      setToast(`${course.code} is now ${!course.is_enrolled ? 'enrolled (AI access enabled)' : 'unenrolled (AI access restricted)'}.`);
      onRefreshAll();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Courses &amp; Study Materials</h1>
          <p className="text-sm text-slate-400">
            Upload PDFs, PPTX slide decks, DOCX notes, TXT notes, and past exam papers with page/slide metadata preserved.
          </p>
        </div>
        <button type="button" onClick={() => setShowNewCourse(true)} className="btn-primary shrink-0">
          <Plus className="h-4 w-4" /> New Course
        </button>
      </div>

      <ErrorBanner message={error} />
      <SuccessToast message={toast} onClose={() => setToast('')} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Course Sidebar */}
        <div className="space-y-3 lg:col-span-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Your Courses ({courses.length})</p>
          {courses.map((c) => {
            const selected = activeCourse?.id === c.id;
            return (
              <div
                key={c.id}
                onClick={() => onSelectCourse(c.id)}
                className={`cursor-pointer rounded-2xl border p-4 transition ${
                  selected
                    ? 'border-indigo-400/60 bg-indigo-500/15 shadow-glow'
                    : 'border-slate-700/60 bg-navy-900/70 hover:border-indigo-400/35'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.color || '#6366f1' }} />
                    <span className="font-mono text-xs font-bold text-indigo-200">{c.code}</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleEnroll(c);
                    }}
                    className={`badge transition ${
                      c.is_enrolled
                        ? 'border border-emerald-400/30 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                        : 'border border-amber-400/30 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                    }`}
                    title="Click to toggle enrollment access control"
                  >
                    {c.is_enrolled ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                    {c.is_enrolled ? 'Enrolled' : 'Restricted'}
                  </button>
                </div>
                <h3 className="mt-1.5 text-sm font-bold text-white">{c.name}</h3>
                <p className="mt-1 text-xs text-slate-400">
                  {c.document_count} files · {c.chunk_count} chunks · Exam: {c.exam_date || 'Not set'}
                </p>
              </div>
            );
          })}
        </div>

        {/* Upload + File Table */}
        <div className="space-y-5 lg:col-span-8">
          {!activeCourse ? (
            <EmptyState icon={FolderPlus} title="Create a course first" description="Add a subject to begin uploading exam materials." />
          ) : (
            <>
              {/* Upload Zone */}
              <div className="glass-card p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-white">
                    Upload to <span className="text-cyan-300">{activeCourse.code}</span>
                  </h2>
                  <span className="text-xs text-slate-400">PDF · PPTX · DOCX · TXT · MD (Max 20 MB)</span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-400">Material Type</label>
                    <select value={docType} onChange={(e) => setDocType(e.target.value)} className="input-dark">
                      {DOC_TYPES.map((dt) => (
                        <option key={dt.value} value={dt.value}>
                          {dt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-400">Source Label (optional)</label>
                    <input
                      type="text"
                      value={sourceLabel}
                      onChange={(e) => setSourceLabel(e.target.value)}
                      placeholder="e.g., Prof. Kavitha Slides, Korth Ch.7"
                      className="input-dark"
                    />
                  </div>
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    handleUploadFiles(e.dataTransfer.files);
                  }}
                  onClick={() => !uploading && fileInputRef.current?.click()}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition ${
                    dragActive
                      ? 'border-cyan-400 bg-cyan-500/10'
                      : 'border-slate-700 bg-navy-950/60 hover:border-indigo-400/60 hover:bg-indigo-500/5'
                  }`}
                >
                  {uploading ? (
                    <>
                      <Loader2 className="h-9 w-9 animate-spin text-indigo-400" />
                      <p className="mt-3 text-sm font-semibold text-white">Extracting pages, chunking &amp; scanning conflicts...</p>
                    </>
                  ) : (
                    <>
                      <UploadCloud className="h-9 w-9 text-indigo-400" />
                      <p className="mt-3 text-sm font-semibold text-white">Drop a file here or click to browse</p>
                      <p className="mt-1 text-xs text-slate-400">
                        Automatically preserves page/slide numbers, embeds chunks, checks contradictions &amp; analyzes past papers.
                      </p>
                    </>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.pptx,.docx,.txt,.md"
                    className="hidden"
                    onChange={(e) => {
                      handleUploadFiles(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </div>
              </div>

              {/* Hidden replace input */}
              <input
                ref={replaceInputRef}
                type="file"
                accept=".pdf,.pptx,.docx,.txt,.md"
                className="hidden"
                onChange={handleReplaceFile}
              />

              {/* Files List */}
              <div className="glass-card p-5">
                <h2 className="mb-4 text-base font-bold text-white">Uploaded Files ({docs.length})</h2>
                {loading ? (
                  <LoadingState label="Loading course documents..." />
                ) : docs.length === 0 ? (
                  <EmptyState title="No files uploaded yet" description="Upload lecture slides, textbook chapters, notes, or past question papers." />
                ) : (
                  <div className="space-y-3">
                    {docs.map((d) => (
                      <div
                        key={d.id}
                        className="flex flex-col gap-3 rounded-xl border border-slate-700/60 bg-navy-950/60 p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-semibold text-white">{d.original_name}</p>
                            <DocTypeBadge type={d.doc_type} />
                            {d.status === 'ready' ? (
                              <span className="badge border border-emerald-400/25 bg-emerald-500/10 text-emerald-300">
                                <CheckCircle2 className="h-3 w-3" /> Indexed
                              </span>
                            ) : (
                              <span className="badge border border-rose-400/30 bg-rose-500/15 text-rose-300">
                                <FileWarning className="h-3 w-3" /> Error
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400">
                            {d.ext.toUpperCase()} · {(d.size_bytes / 1024).toFixed(1)} KB · {d.page_count} page(s)/slide(s) · {d.chunk_count} chunk(s) · {d.word_count} words
                          </p>
                          {d.status === 'error' && (
                            <p className="text-xs text-rose-300">{d.error_message}</p>
                          )}
                          {d.topics?.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {d.topics.slice(0, 4).map((t) => (
                                <span key={t} className="rounded-md bg-slate-800/80 px-2 py-0.5 text-[11px] text-slate-300">
                                  {t}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onInspectSource({ document_id: d.id, source_file: d.original_name })}
                            className="btn-secondary px-3 py-2 text-xs"
                            title="Inspect extracted pages/slides"
                          >
                            <Eye className="h-3.5 w-3.5" /> Pages
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setReplacingId(d.id);
                              replaceInputRef.current?.click();
                            }}
                            className="btn-secondary px-2.5 py-2 text-xs"
                            title="Replace file"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteDoc(d)}
                            className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2 text-rose-300 transition hover:bg-rose-500/20"
                            title="Delete file"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Create Course Modal */}
      {showNewCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={() => setShowNewCourse(false)}>
          <form
            onSubmit={handleCreateCourse}
            onClick={(e) => e.stopPropagation()}
            className="glass-card w-full max-w-md space-y-4 border-indigo-400/30 p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Create New Course</h3>
              <button type="button" onClick={() => setShowNewCourse(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">Course Code</label>
              <input
                required
                value={newCourse.code}
                onChange={(e) => setNewCourse({ ...newCourse, code: e.target.value })}
                placeholder="e.g., CS304"
                className="input-dark"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">Course Name</label>
              <input
                required
                value={newCourse.name}
                onChange={(e) => setNewCourse({ ...newCourse, name: e.target.value })}
                placeholder="e.g., Design & Analysis of Algorithms"
                className="input-dark"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">Instructor</label>
                <input
                  value={newCourse.instructor}
                  onChange={(e) => setNewCourse({ ...newCourse, instructor: e.target.value })}
                  placeholder="Prof. Name"
                  className="input-dark"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">Exam Date</label>
                <input
                  type="date"
                  value={newCourse.exam_date}
                  onChange={(e) => setNewCourse({ ...newCourse, exam_date: e.target.value })}
                  className="input-dark"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowNewCourse(false)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Create Course
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
