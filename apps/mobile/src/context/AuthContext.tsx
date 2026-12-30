import NetInfo from '@react-native-community/netinfo';
import { darkTokens, lightTokens, type ThemeTokens } from '@pulsofit/ui';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import { ApiError, apiFetch, getTokens, revokeSessionOnServer, saveTokens } from '../lib/api';
import { cacheGet, cacheSet, flushMobileOutbox, getOutboxCount } from '../lib/sqlite';

const AUTH_ME_CACHE_KEY = 'auth_me';

export interface MobileUserMe {
  user: { id: string; email: string; isTeenAccount: boolean };
  profile: { fullName: string; phone: string; heightCm: string | null };
  preferences: {
    weightUnit: 'kg' | 'lb';
    theme: 'light' | 'dark' | 'system';
    reducedMotion: boolean;
    gamificationMode: 'full' | 'minimal' | 'off';
    autoStartRestTimer: boolean;
    soundEnabled: boolean;
    hapticsEnabled: boolean;
    notificationsEnabled: boolean;
    consentBodyMetrics: boolean;
  };
}

interface AuthContextValue {
  me: MobileUserMe | null;
  loading: boolean;
  isOnline: boolean;
  pendingSync: number;
  tokens: ThemeTokens;
  refreshMe: () => Promise<void>;
  refreshSync: () => Promise<void>;
  loginWithTokens: (access: string, refresh: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [me, setMe] = useState<MobileUserMe | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const [pendingSync, setPendingSync] = useState(0);

  const refreshSync = useCallback(async () => {
    setPendingSync(await getOutboxCount());
  }, []);

  const refreshMe = useCallback(async () => {
    const { accessToken, refreshToken } = await getTokens();
    if (!accessToken && !refreshToken) {
      setMe(null);
      setLoading(false);
      return;
    }

    // Hydrate cached user immediately so the app opens logged in even offline
    const cached = await cacheGet<MobileUserMe>(AUTH_ME_CACHE_KEY).catch(() => null);
    if (cached) {
      setMe(cached);
      setLoading(false);
    }

    try {
      const data = await apiFetch<MobileUserMe>('/users/me');
      setMe(data);
      await cacheSet(AUTH_ME_CACHE_KEY, data).catch(() => undefined);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await saveTokens(null, null);
        await cacheSet(AUTH_ME_CACHE_KEY, null).catch(() => undefined);
        setMe(null);
      }
      // On offline/network/5xx errors, keep the user signed in with cached profile
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshMe();
    void refreshSync();
  }, [refreshMe, refreshSync]);

  useEffect(() => {
    const unsub = NetInfo.addEventListener(async (state) => {
      const online = Boolean(state.isConnected);
      setIsOnline(online);
      if (online) {
        try {
          await flushMobileOutbox();
        } finally {
          await refreshSync();
        }
      }
    });
    return () => unsub();
  }, [refreshSync]);

  const prefTheme = me?.preferences.theme ?? 'system';
  const effectiveDark = prefTheme === 'dark' || (prefTheme === 'system' && systemScheme === 'dark');
  const tokens = effectiveDark ? darkTokens : lightTokens;

  const loginWithTokens = useCallback(
    async (access: string, refresh: string) => {
      await saveTokens(access, refresh);
      await refreshMe();
    },
    [refreshMe],
  );

  const logout = useCallback(async () => {
    await revokeSessionOnServer();
    await saveTokens(null, null);
    await cacheSet(AUTH_ME_CACHE_KEY, null).catch(() => undefined);
    setMe(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        me,
        loading,
        isOnline,
        pendingSync,
        tokens,
        refreshMe,
        refreshSync,
        loginWithTokens,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
