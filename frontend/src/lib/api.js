import { getToken } from './auth.js';

async function request(path, { method = 'GET', body, auth = true } = {}) {
  if (import.meta.env.MODE === 'demo') {
    if (path === '/db-ping') return { guest: true };
    if (path !== '/workouts') throw new Error('Guest mode supports workouts only.');
    const key = 'pitt-fitness-demo-v1';
    const data = JSON.parse(sessionStorage.getItem(key) || 'null') ?? [
      { id: 1, exercise: 'Campus walk', type: 'Cardio', duration: 25, intensity: 'Moderate', calories: 110, date: new Date().toISOString() }
    ];
    if (method === 'POST') {
      data.unshift({ ...body, id: Date.now(), date: body.date + 'T12:00:00' });
    }
    sessionStorage.setItem(key, JSON.stringify(data));
    return { data };
  }
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    const error = new Error(data?.message || `Request failed (${res.status})`);
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data;
}

export const api = {
  get: (path, opts) => request(path, { ...opts, method: 'GET' }),
  post: (path, body, opts) => request(path, { ...opts, method: 'POST', body }),
};
