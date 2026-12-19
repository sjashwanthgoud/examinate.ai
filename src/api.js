const API_BASE = '/api';

async function request(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = isFormData ? { ...(options.headers || {}) } : { 'Content-Type': 'application/json', ...(options.headers || {}) };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  let data = null;
  try {
    data = await res.json();
  } catch (_) {
    data = null;
  }

  if (!res.ok) {
    const err = new Error(data?.error || `Request failed with status ${res.status}`);
    err.status = res.status;
    err.code = data?.code;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  // System & Dashboard
  getDashboard: () => request('/dashboard'),
  getHealth: () => request('/system/health'),
  getConfigStatus: () => request('/system/config-status'),

  // Courses
  getCourses: () => request('/courses'),
  createCourse: (payload) => request('/courses', { method: 'POST', body: JSON.stringify(payload) }),
  updateCourse: (id, payload) => request(`/courses/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteCourse: (id) => request(`/courses/${id}`, { method: 'DELETE' }),
  getCourseTopics: (id) => request(`/courses/${id}/topics`),

  // Documents
  getDocuments: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/documents${qs ? `?${qs}` : ''}`);
  },
  uploadDocument: (formData) => request('/documents/upload', { method: 'POST', body: formData }),
  replaceDocument: (id, formData) => request(`/documents/${id}/replace`, { method: 'POST', body: formData }),
  deleteDocument: (id) => request(`/documents/${id}`, { method: 'DELETE' }),
  getDocumentChunks: (id) => request(`/documents/${id}/chunks`),

  // Grounded Q&A
  askQuestion: (payload) => request('/qa/ask', { method: 'POST', body: JSON.stringify(payload) }),
  getSessions: () => request('/qa/sessions'),
  getSession: (id) => request(`/qa/sessions/${id}`),
  deleteSession: (id) => request(`/qa/sessions/${id}`, { method: 'DELETE' }),

  // Conflicts
  getConflicts: (courseId) => request(`/conflicts${courseId ? `?courseId=${encodeURIComponent(courseId)}` : ''}`),
  scanConflicts: (courseId) => request('/conflicts/scan', { method: 'POST', body: JSON.stringify(courseId ? { course_id: courseId } : {}) }),
  updateConflictStatus: (id, status) => request(`/conflicts/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),

  // Past Paper Analyzer
  getPaperAnalysis: (courseId) => request(`/papers/${courseId}`),
  analyzePapers: (courseId) => request(`/papers/${courseId}/analyze`, { method: 'POST' }),

  // Quizzes & Weak Topics
  getQuizzes: (courseId) => request(`/quizzes${courseId ? `?courseId=${encodeURIComponent(courseId)}` : ''}`),
  generateQuiz: (payload) => request('/quizzes/generate', { method: 'POST', body: JSON.stringify(payload) }),
  submitQuiz: (quizId, answers) => request(`/quizzes/${quizId}/submit`, { method: 'POST', body: JSON.stringify({ answers }) }),
  updateTopicFeedback: (payload) => request('/quizzes/topics/feedback', { method: 'POST', body: JSON.stringify(payload) }),

  // 5-Day Smart Revision Planner
  getPlan: (courseId) => request(`/planner/${courseId}`),
  generatePlan: (payload) => request('/planner/generate', { method: 'POST', body: JSON.stringify(payload) }),
  toggleTask: (taskId, isCompleted) => request(`/planner/tasks/${taskId}`, { method: 'PATCH', body: JSON.stringify({ is_completed: isCompleted }) }),
};
