import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, getStoredTokens, setStoredTokens } from '../lib/api.js';
import { flushOutbox, listOutboxMutations } from '../lib/offline.js';

export interface UserMe {
  user: {
    id: string;
    email: string;
    isTeenAccount: boolean;
    createdAt: string;
  };
  profile: {
    fullName: string;
    phone: string;
    avatarUrl: string | null;
    heightCm: string | null;
    initialWeightKg: string | null;
  };
  preferences: {
    weightUnit: 'kg' | 'lb';
    distanceUnit: 'km' | 'mi';
    measurementUnit: 'cm' | 'in';
    theme: 'light' | 'dark' | 'system';
    reducedMotion: boolean;
    gamificationMode: 'full' | 'minimal' | 'off';
    autoStartRestTimer: boolean;
    soundEnabled: boolean;
    hapticsEnabled: boolean;
    notificationsEnabled: boolean;
    bodyMetricsReminderEnabled: boolean;
    consentBodyMetrics: boolean;
    consentLocation: boolean;
  };
}

interface AuthContextValue {
  me: UserMe | null;
  loading: boolean;
  isOnline: boolean;
  pendingSyncCount: number;
  refreshMe: () => Promise<void>;
  refreshSyncStatus: () => Promise<void>;
  loginWithTokens: (accessToken: string, refreshToken: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<UserMe | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [pendingSyncCount, setPendingSyncCount] = useState(0);

  const refreshSyncStatus = useCallback(async () => {
    const pending = await listOutboxMutations();
    setPendingSyncCount(pending.length);
  }, []);

  const refreshMe = useCallback(async () => {
    const { accessToken } = getStoredTokens();
    if (!accessToken) {
      setMe(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiFetch<UserMe>('/users/me');
      setMe(data);
    } catch {
      setMe(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshMe();
    void refreshSyncStatus();
  }, [refreshMe, refreshSyncStatus]);

  useEffect(() => {
    const theme = me?.preferences?.theme ?? 'system';
    const root = document.documentElement;
    if (theme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', theme);
  }, [me?.preferences?.theme]);

  useEffect(() => {
    const handleOnline = async () => {
      setIsOnline(true);
      try {
        await flushOutbox();
      } finally {
        await refreshSyncStatus();
      }
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [refreshSyncStatus]);

  const loginWithTokens = useCallback(
    async (accessToken: string, refreshToken: string) => {
      setStoredTokens(accessToken, refreshToken);
      await refreshMe();
    },
    [refreshMe],
  );

  const logout = useCallback(async () => {
    const { refreshToken } = getStoredTokens();
    if (refreshToken) {
      try {
        await apiFetch('/auth/logout', {
          method: 'POST',
          body: JSON.stringify({ refreshToken }),
        });
      } catch {
        // Ignore network failure on logout
      }
    }
    setStoredTokens(null, null);
    setMe(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        me,
        loading,
        isOnline,
        pendingSyncCount,
        refreshMe,
        refreshSyncStatus,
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
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
