import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useAuth } from '../context/AuthContext';

/**
 * Retorna true quando o usuário pede menos movimento, seja no app
 * (preferência "reduzir animações") ou no sistema operacional.
 */
export function useReducedMotion(): boolean {
  const { me } = useAuth();
  const [systemReduced, setSystemReduced] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => mounted && setSystemReduced(v))
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystemReduced);
    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  return systemReduced || Boolean(me?.preferences.reducedMotion);
}

export const gradients = {
  hero: ['#8B5CF6', '#6D28D9', '#4C1D95'] as const,
  heroDark: ['#6D28D9', '#4C1D95', '#2E1065'] as const,
  success: ['#34D399', '#059669'] as const,
  warm: ['#F472B6', '#7C3AED'] as const,
  sky: ['#38BDF8', '#6366F1'] as const,
  rest: ['#2DD4BF', '#0EA5E9'] as const,
};

export const shadow = {
  soft: {
    shadowColor: '#5B21B6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 4,
  },
  strong: {
    shadowColor: '#5B21B6',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
} as const;
