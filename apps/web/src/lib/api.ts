const API_BASE =
  import.meta.env.VITE_API_URL ?? 'https://theo-unburnished-mistakenly.ngrok-free.dev/api/v1';

const ACCESS_KEY = 'pulsofit_access_token';
const REFRESH_KEY = 'pulsofit_refresh_token';

export function getStoredTokens() {
  return {
    accessToken: localStorage.getItem(ACCESS_KEY),
    refreshToken: localStorage.getItem(REFRESH_KEY),
  };
}

export function setStoredTokens(accessToken: string | null, refreshToken: string | null) {
  if (accessToken) localStorage.setItem(ACCESS_KEY, accessToken);
  else localStorage.removeItem(ACCESS_KEY);

  if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
  else localStorage.removeItem(REFRESH_KEY);
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  const { refreshToken } = getStoredTokens();
  if (!refreshToken) return null;

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true',
        },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) {
        setStoredTokens(null, null);
        return null;
      }
      const data = await res.json();
      setStoredTokens(data.accessToken, data.refreshToken);
      return data.accessToken as string;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  retryOnAuth = true,
): Promise<T> {
  const { accessToken } = getStoredTokens();
  const headers = new Headers(init.headers);
  headers.set('ngrok-skip-browser-warning', 'true');
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });

  if (res.status === 401 && retryOnAuth) {
    const newAccess = await tryRefreshToken();
    if (newAccess) {
      headers.set('Authorization', `Bearer ${newAccess}`);
      const retryRes = await fetch(`${API_BASE}${path}`, { ...init, headers });
      if (retryRes.ok) return retryRes.json() as Promise<T>;
    }
  }

  const text = await res.text();
  const json = text ? JSON.parse(text) : {};

  if (!res.ok) {
    throw new ApiError(res.status, json.message ?? 'Erro na requisição', json.error);
  }

  return json as T;
}
