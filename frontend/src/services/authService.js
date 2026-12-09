const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5212";
const AUTH_STORAGE_KEY = "findly_auth_session";

async function parseApiResponse(response) {
  let payload;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || (payload && payload.success === false)) {
    const message =
      payload?.message ||
      `Error en la solicitud (${response.status}). Inténtalo nuevamente.`;
    const error = new Error(message);
    error.status = response.status;
    error.data = payload;
    throw error;
  }

  return payload?.data ?? payload;
}

export async function loginRequest({ correo, password }) {
  const response = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      Correo: correo.trim(),
      Password: password,
    }),
  });

  return parseApiResponse(response);
}

export async function registerRequest({ nombreCompleto, correo, password }) {
  const response = await fetch(`${API_BASE_URL}/api/v1/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      NombreCompleto: nombreCompleto.trim(),
      Correo: correo.trim(),
      Password: password,
    }),
  });

  return parseApiResponse(response);
}

export function getStoredSession() {
  try {
    const raw =
      localStorage.getItem(AUTH_STORAGE_KEY) ||
      sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!parsed?.token) return null;

    if (parsed.expirationUtc && Date.now() >= Date.parse(parsed.expirationUtc)) {
      clearStoredSession();
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredSession(sessionData, remember = true) {
  clearStoredSession();
  const storage = remember ? localStorage : sessionStorage;
  storage.setItem(AUTH_STORAGE_KEY, JSON.stringify(sessionData));
}

export function clearStoredSession() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
  sessionStorage.removeItem(AUTH_STORAGE_KEY);
}

export async function authFetch(endpoint, options = {}, token = null) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  return parseApiResponse(response);
}