// Python analysis engine client. This is the ONLY place the app sends a password
// for analysis, and it goes straight to the engine, never to the Node.js API (NFR-01.2).
import { request } from './http.js';

const BASE = import.meta.env?.VITE_ENGINE_BASE ?? '/engine';

export const engine = {
  analyze: ({ password, userInputs = [], checkBreach = true, policy = null }, signal) =>
    request(`${BASE}/analyze`, { method: 'POST', body: { password, userInputs, checkBreach, policy }, credentials: 'omit', signal }),
  generate: (options) => request(`${BASE}/generate`, { method: 'POST', body: options, credentials: 'omit' }),
};
