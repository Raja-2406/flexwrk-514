import { supabase } from './supabase';

export const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:4000';

/**
 * Fires a lightweight health check to wake up Render's free tier in the background.
 */
export async function pingApiHealth(): Promise<{ ok: boolean; paymentMode?: string }> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/health`, { method: 'GET' });
    if (!res.ok) return { ok: false };
    const data = await res.json();
    return { ok: true, paymentMode: data.paymentMode };
  } catch {
    return { ok: false };
  }
}

/**
 * Authenticated REST helper for calling the Render Node.js/Express API.
 * Automatically attaches the active Supabase access token.
 */
export async function apiRequest<T>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.error || `API request failed (${res.status})`);
  }
  return payload as T;
}
