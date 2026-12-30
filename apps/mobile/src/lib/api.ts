import * as SecureStore from 'expo-secure-store';

const API_BASE =
  process.env.EXPO_PUBLIC_API_URL ?? 'https://theo-unburnished-mistakenly.ngrok-free.dev/api/v1';

const ACCESS_KEY = 'pulsofit_access_token';
const REFRESH_KEY = 'pulsofit_refresh_token';

const BASE_HEADERS: Record<string, string> = {
  'ngrok-skip-browser-warning': 'true',
  'x-client-platform': 'mobile',
};

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function getTokens() {
  const [accessToken, refreshToken] = await Promise.all([
    SecureStore.getItemAsync(ACCESS_KEY).catch(() => null),
    SecureStore.getItemAsync(REFRESH_KEY).catch(() => null),
  ]);
  return { accessToken, refreshToken };
}

export async function saveTokens(accessToken: string | null, refreshToken: string | null) {
  if (accessToken) await SecureStore.setItemAsync(ACCESS_KEY, accessToken).catch(() => undefined);
  else await SecureStore.deleteItemAsync(ACCESS_KEY).catch(() => undefined);

  if (refreshToken) await SecureStore.setItemAsync(REFRESH_KEY, refreshToken).catch(() => undefined);
  else await SecureStore.deleteItemAsync(REFRESH_KEY).catch(() => undefined);
}

type RefreshResult =
  | { status: 'ok'; accessToken: string }
  | { status: 'invalid' }
  | { status: 'transient' };

let refreshPromise: Promise<RefreshResult> | null = null;

async function performRefresh(): Promise<RefreshResult> {
  const { refreshToken } = await getTokens();
  if (!refreshToken) return { status: 'invalid' };
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: {
        ...BASE_HEADERS,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refreshToken }),
    });
    if (res.status === 401) {
      await saveTokens(null, null);
      return { status: 'invalid' };
    }
    if (!res.ok) {
      return { status: 'transient' };
    }
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if (!data?.accessToken || !data?.refreshToken) {
      return { status: 'transient' };
    }
    await saveTokens(data.accessToken, data.refreshToken);
    return { status: 'ok', accessToken: data.accessToken as string };
  } catch {
    // Offline, timeout, or transient tunnel error: keep tokens intact
    return { status: 'transient' };
  }
}

function tryRefresh(): Promise<RefreshResult> {
  if (!refreshPromise) {
    refreshPromise = performRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export async function revokeSessionOnServer(): Promise<void> {
  const { refreshToken } = await getTokens();
  if (!refreshToken) return;
  try {
    await fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      headers: {
        ...BASE_HEADERS,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refreshToken }),
    });
  } catch {
    // Best-effort revocation when logging out manually
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { accessToken } = await getTokens();
  const headers: Record<string, string> = {
    ...BASE_HEADERS,
    ...(init.headers as Record<string, string>),
  };
  if (init.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }

  let res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (res.status === 401) {
    const refresh = await tryRefresh();
    if (refresh.status === 'ok') {
      headers['Authorization'] = `Bearer ${refresh.accessToken}`;
      res = await fetch(`${API_BASE}${path}`, { ...init, headers });
    } else if (refresh.status === 'transient') {
      throw new ApiError(503, 'Sem conexão com o servidor no momento.', 'OFFLINE_OR_TRANSIENT');
    } else {
      throw new ApiError(401, 'Sua sessão expirou. Faça login novamente.', 'SESSION_EXPIRED');
    }
  }

  const text = await res.text();
  let json: Record<string, unknown> = {};
  if (text) {
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      throw new ApiError(
        res.ok ? 502 : res.status,
        'Resposta inválida do servidor.',
        'INVALID_RESPONSE',
      );
    }
  }
  if (!res.ok) {
    throw new ApiError(
      res.status,
      typeof json.message === 'string' ? json.message : 'Erro na comunicação com o servidor',
      typeof json.error === 'string' ? json.error : undefined,
    );
  }
  return json as T;
}
