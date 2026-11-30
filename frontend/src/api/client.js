const TOKEN_KEY = 'site-tracker.token';

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details || [];
  }
}

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) =>
  token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY);
export const TOKEN_STORAGE_KEY = TOKEN_KEY;

let unauthorizedHandler = null;
/** Called when a request that carried a token gets 401 (expired or revoked session). */
export function onUnauthorized(handler) {
  unauthorizedHandler = handler;
}

/**
 * Calls the backend REST API. Adds the JWT, parses JSON, and turns every failure
 * (network, HTTP error, bad JSON) into an ApiError with a readable message.
 */
export async function api(path, { method = 'GET', body, signal } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Check your connection and try again.');
  }

  if (res.status === 204) return null;

  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    const e = data?.error;
    const err = new ApiError(
      res.status,
      e?.code || 'HTTP_ERROR',
      e?.message || `Request failed with status ${res.status}`,
      e?.details
    );
    if (res.status === 401 && token && unauthorizedHandler) unauthorizedHandler(err);
    throw err;
  }
  return data;
}

/** { fieldName: 'message; message' } from a validation error, for showing next to inputs. */
export function fieldErrors(err) {
  if (!Array.isArray(err?.details)) return {};
  return Object.fromEntries(err.details.map((d) => [d.field, d.messages.join('; ')]));
}
