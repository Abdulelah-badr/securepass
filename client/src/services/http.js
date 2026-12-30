// Small fetch wrapper. Errors carry the server's error code so the UI can show a
// localized message. Request bodies are never logged.

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message || code);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function request(url, { method = 'GET', body, credentials = 'same-origin', signal } = {}) {
  let res;
  try {
    res = await fetch(url, {
      method,
      credentials,
      signal,
      cache: 'no-store',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new ApiError(0, 'NETWORK_ERROR', 'Network error');
  }
  if (res.status === 204) return null;
  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json().catch(() => null) : null;
  if (!res.ok) throw new ApiError(res.status, data?.error ?? 'HTTP_ERROR', data?.message, data?.details);
  return data;
}
