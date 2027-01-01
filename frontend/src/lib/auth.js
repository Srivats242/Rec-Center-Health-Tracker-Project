const TOKEN_KEY = 'pitt_fit_token';
const USER_KEY = 'pitt_fit_user';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getUser() {
  if (['cloud','demo'].includes(import.meta.env.MODE)) return {username:'Guest'};
  const raw = localStorage.getItem(USER_KEY);
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function isAuthenticated() {
  return ['cloud','demo'].includes(import.meta.env.MODE) || Boolean(getToken());
}
