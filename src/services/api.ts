import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config/env';

const TOKEN_KEY = 'intefai_token';

export function getApiBase(): string {
  return API_BASE_URL.replace(/\/$/, '');
}

export async function getToken(): Promise<string | null> {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export async function setToken(token: string | null): Promise<void> {
  if (token) await AsyncStorage.setItem(TOKEN_KEY, token);
  else await AsyncStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Quick connectivity check (login screen / diagnostics). */
export async function pingApiHealth(
  timeoutMs = 8_000,
): Promise<{ ok: boolean; ms: number; error?: string }> {
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${getApiBase()}/health`, {
      signal: controller.signal,
    });
    const ms = Date.now() - started;
    if (!res.ok) {
      return { ok: false, ms, error: `HTTP ${res.status}` };
    }
    return { ok: true, ms };
  } catch (err) {
    const ms = Date.now() - started;
    const aborted =
      err instanceof Error &&
      (err.name === 'AbortError' || err.message.includes('aborted'));
    return {
      ok: false,
      ms,
      error: aborted
        ? `Timed out after ${timeoutMs / 1000}s`
        : err instanceof Error
          ? err.message
          : 'Network error',
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function apiJson<T>(
  path: string,
  options: RequestInit & { timeoutMs?: number } = {},
): Promise<T> {
  const { timeoutMs = 20_000, ...fetchOptions } = options;
  const headers = new Headers(fetchOptions.headers);
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const token = await getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res: Response;
  try {
    res = await fetch(`${getApiBase()}${path}`, {
      ...fetchOptions,
      headers,
      signal: controller.signal,
    });
  } catch (err) {
    const aborted =
      err instanceof Error &&
      (err.name === 'AbortError' || err.message.includes('aborted'));
    throw new ApiError(
      aborted
        ? `Request timed out. Check backend at ${getApiBase()}.`
        : `Cannot reach server at ${getApiBase()}. Start the backend and set API_BASE_URL in src/config/env.ts (emulator: 10.0.2.2; phone: your PC Wi‑Fi IP).`,
      0,
    );
  } finally {
    clearTimeout(timer);
  }
  const text = await res.text();
  if (!res.ok) {
    let msg = text || res.statusText;
    try {
      const j = JSON.parse(text) as { message?: string | string[] };
      if (Array.isArray(j.message)) msg = j.message.join(', ');
      else if (j.message) msg = String(j.message);
    } catch {
      /* keep text */
    }
    throw new ApiError(msg, res.status);
  }
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

/** Fetch authenticated CSV export (reports). */
export async function apiDownloadCsv(
  path: string,
  timeoutMs = 60_000,
): Promise<string> {
  const token = await getToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res: Response;
  try {
    res = await fetch(`${getApiBase()}${path}`, {
      headers,
      signal: controller.signal,
    });
  } catch (err) {
    const aborted =
      err instanceof Error &&
      (err.name === 'AbortError' || err.message.includes('aborted'));
    throw new ApiError(
      aborted ? 'Export timed out. Try a smaller date range.' : 'Download failed',
      0,
    );
  } finally {
    clearTimeout(timer);
  }

  const text = await res.text();
  if (!res.ok) {
    let msg = text || res.statusText;
    try {
      const j = JSON.parse(text) as { message?: string | string[] };
      if (Array.isArray(j.message)) msg = j.message.join(', ');
      else if (j.message) msg = String(j.message);
    } catch {
      /* keep text */
    }
    throw new ApiError(msg, res.status);
  }
  return text;
}

export type UploadFilePayload = {
  uri: string;
  name: string;
  type: string;
};

/** Multipart upload (e.g. hero video). Do not set Content-Type — fetch sets boundary. */
export async function apiUpload<T>(
  path: string,
  file: UploadFilePayload,
  fieldName = 'video',
  timeoutMs = 120_000,
): Promise<T> {
  const fd = new FormData();
  fd.append(fieldName, {
    uri: file.uri,
    name: file.name,
    type: file.type,
  } as unknown as Blob);

  const token = await getToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res: Response;
  try {
    res = await fetch(`${getApiBase()}${path}`, {
      method: 'POST',
      body: fd,
      headers,
      signal: controller.signal,
    });
  } catch (err) {
    const aborted =
      err instanceof Error &&
      (err.name === 'AbortError' || err.message.includes('aborted'));
    throw new ApiError(
      aborted ? 'Upload timed out. Try a smaller file or check your connection.' : 'Upload failed',
      0,
    );
  } finally {
    clearTimeout(timer);
  }

  const text = await res.text();
  if (!res.ok) {
    let msg = text || res.statusText;
    try {
      const j = JSON.parse(text) as { message?: string | string[] };
      if (Array.isArray(j.message)) msg = j.message.join(', ');
      else if (j.message) msg = String(j.message);
    } catch {
      /* keep text */
    }
    throw new ApiError(msg, res.status);
  }
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}
