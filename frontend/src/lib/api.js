const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

async function apiFetch(path, options = {}, token) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || 'Request failed');
  }

  return data.data;
}

export async function fetchSaves(token) {
  return apiFetch('/saves', {}, token);
}

export async function saveUrl(url, token) {
  return apiFetch('/save', { method: 'POST', body: JSON.stringify({ url }) }, token);
}

export async function deleteSave(id, token) {
  return apiFetch(`/saves/${id}`, { method: 'DELETE' }, token);
}

export async function searchSaves(query, token, mode = 'keyword') {
  return apiFetch(`/search?q=${encodeURIComponent(query)}&mode=${mode}`, {}, token);
}

export async function fetchDigest(token) {
  return apiFetch('/digest', {}, token);
}
