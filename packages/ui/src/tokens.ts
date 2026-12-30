export const lightTokens = {
  primary: '#7C3AED',
  primaryDark: '#5B21B6',
  primaryLight: '#EDE9FE',
  white: '#FFFFFF',
  background: '#F8F7FC',
  surface: '#FFFFFF',
  surfaceAlt: '#F3F1FA',
  text: '#18181B',
  textMuted: '#52525B',
  border: '#D4D4D8',
  borderStrong: '#71717A',
  success: '#15803D',
  successSoft: '#DCFCE7',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  info: '#0369A1',
  infoSoft: '#E0F2FE',
} as const;

export const darkTokens = {
  primary: '#8B5CF6',
  primaryDark: '#6D28D9',
  primaryLight: '#2E1065',
  white: '#FFFFFF',
  background: '#0F0E13',
  surface: '#18171F',
  surfaceAlt: '#22202B',
  text: '#F4F4F5',
  textMuted: '#A1A1AA',
  border: '#3F3F46',
  borderStrong: '#71717A',
  success: '#22C55E',
  successSoft: '#14532D',
  warning: '#F59E0B',
  warningSoft: '#451A03',
  danger: '#EF4444',
  dangerSoft: '#450A0A',
  info: '#38BDF8',
  infoSoft: '#0C4A6E',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  '2xl': 32,
  '3xl': 48,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
} as const;

export const workoutColors = [
  '#7C3AED',
  '#2563EB',
  '#0D9488',
  '#16A34A',
  '#D97706',
  '#DB2777',
  '#DC2626',
  '#4F46E5',
] as const;

export type ThemeTokens = typeof lightTokens | typeof darkTokens;
