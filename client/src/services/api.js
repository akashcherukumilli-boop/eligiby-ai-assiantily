import { auth } from '@/lib/firebase';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function request(path, { method = 'GET', body, authRequired = false } = {}) {
  const headers = { 'Content-Type': 'application/json' };

  if (auth?.currentUser) {
    try {
      const token = await auth.currentUser.getIdToken();
      headers.Authorization = `Bearer ${token}`;
    } catch {
      if (authRequired) {
        throw new Error('Unable to acquire authentication token. Please sign in again.');
      }
    }
  } else if (authRequired) {
    throw new Error('Please sign in to perform this action.');
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    const message =
      data?.error ||
      (res.status === 0
        ? 'Cannot reach the backend server. Ensure Express API is running.'
        : `Request failed with status ${res.status}`);
    const err = new Error(message);
    err.status = res.status;
    err.details = data?.details;
    throw err;
  }

  return data;
}

export const api = {
  health: () => request('/api/health'),

  // Schemes
  getSchemesMeta: () => request('/api/schemes/meta'),
  getSchemes: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/api/schemes${suffix}`);
  },
  getScheme: (idOrSlug) => request(`/api/schemes/${encodeURIComponent(idOrSlug)}`),
  createScheme: (payload) => request('/api/schemes', { method: 'POST', body: payload, authRequired: true }),
  updateScheme: (id, payload) => request(`/api/schemes/${id}`, { method: 'PUT', body: payload, authRequired: true }),
  updateSchemeStatus: (id, status) =>
    request(`/api/schemes/${id}/status`, { method: 'PATCH', body: { status }, authRequired: true }),
  deleteScheme: (id) => request(`/api/schemes/${id}`, { method: 'DELETE', authRequired: true }),

  // Assessments
  evaluateEligibility: (payload) => request('/api/assessments/evaluate', { method: 'POST', body: payload }),
  getMyAssessments: () => request('/api/assessments/mine', { authRequired: true }),
  getAssessment: (id) => request(`/api/assessments/${id}`, { authRequired: true }),

  // Chatbot
  sendChat: (payload) => request('/api/chat', { method: 'POST', body: payload }),

  // User profile, saved schemes & application tracker
  getMe: () => request('/api/users/me', { authRequired: true }),
  updateMe: (payload) => request('/api/users/me', { method: 'PATCH', body: payload, authRequired: true }),
  getSavedSchemes: () => request('/api/users/me/saved', { authRequired: true }),
  saveScheme: (schemeId) => request(`/api/users/me/saved/${schemeId}`, { method: 'POST', authRequired: true }),
  removeSavedScheme: (schemeId) => request(`/api/users/me/saved/${schemeId}`, { method: 'DELETE', authRequired: true }),
  getTracker: () => request('/api/users/me/tracker', { authRequired: true }),
  upsertTracker: (payload) => request('/api/users/me/tracker', { method: 'POST', body: payload, authRequired: true }),
  updateTracker: (id, payload) => request(`/api/users/me/tracker/${id}`, { method: 'PATCH', body: payload, authRequired: true }),
  deleteTracker: (id) => request(`/api/users/me/tracker/${id}`, { method: 'DELETE', authRequired: true }),

  // Admin analytics
  getAdminMetrics: () => request('/api/admin/metrics', { authRequired: true }),
  getAdminUsersSummary: () => request('/api/admin/users', { authRequired: true }),
};
