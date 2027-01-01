import { getToken } from './auth.js';

let pending;
async function guest(){
 const existing=sessionStorage.getItem('rec-cloud');
 if(existing)return existing;
 pending ??= fetch('/guest',{method:'POST'}).then(async r=>{
  if(!r.ok) throw Error('Unable to start guest session.');
  const {token}=await r.json();
  sessionStorage.setItem('rec-cloud',token);return token
 }).finally(()=>{pending=null});
 return pending;
}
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
  if (import.meta.env.MODE === 'cloud') headers.Authorization='Bearer '+await guest();
  else if (auth) {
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

  if(res.status===401 && import.meta.env.MODE==='cloud')sessionStorage.removeItem('rec-cloud');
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
