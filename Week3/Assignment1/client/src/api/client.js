const API_BASE = import.meta.env.VITE_API_URL || '';
const TOKEN_KEY = 'taskflow_jwt_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

/**
 * Send a JSON HTTP request to the backend API with optional Bearer JWT.
 */
export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const text = await response.text();
  let data = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = {};
    }
  }

  if (!response.ok) {
    if (response.status >= 500 && !data.message) {
      throw new Error(
        `Backend server error (${response.status}). Make sure the Express server is running on port 5000 and connected to MongoDB.`
      );
    }
    throw new Error(data.message || `Request failed with status ${response.status}`);
  }

  return data;
}
