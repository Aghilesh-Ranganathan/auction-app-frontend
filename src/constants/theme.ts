export const Colors = {
  light: {
    text: '#0F172A',
    textSecondary: '#64748B',
    background: '#F8FAFC',
    surface: '#FFFFFF',
    surfaceMuted: '#F1F5F9',
    border: '#E2E8F0',
    primary: '#4F46E5',
    primaryText: '#FFFFFF',
    primarySoft: '#EEF2FF',
    success: '#15803D',
    successBg: '#DCFCE7',
    warning: '#B45309',
    warningBg: '#FEF3C7',
    danger: '#B91C1C',
    dangerBg: '#FEE2E2',
    info: '#1D4ED8',
    infoBg: '#DBEAFE',
  },
  dark: {
    text: '#F1F5F9',
    textSecondary: '#94A3B8',
    background: '#0B0F17',
    surface: '#131A24',
    surfaceMuted: '#1C2533',
    border: '#263142',
    primary: '#818CF8',
    primaryText: '#0B0F17',
    primarySoft: '#1E1B4B',
    success: '#4ADE80',
    successBg: '#12321F',
    warning: '#FBBF24',
    warningBg: '#3A2A0A',
    danger: '#F87171',
    dangerBg: '#3B1414',
    info: '#60A5FA',
    infoBg: '#11243F',
  },
} as const;

export type Palette = { [K in keyof typeof Colors.light]: string };
export type ThemeColor = keyof Palette;

export const Spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const Radius = { sm: 6, md: 10, lg: 14, pill: 999 } as const;
/** Subtle elevation for cards and popovers (`boxShadow` works on web and the new RN architecture). */
export const Shadow = {
  card: { boxShadow: '0px 1px 2px rgba(15, 23, 42, 0.06), 0px 1px 3px rgba(15, 23, 42, 0.04)' },
  popover: { boxShadow: '0px 12px 32px rgba(15, 23, 42, 0.16), 0px 2px 6px rgba(15, 23, 42, 0.08)' },
} as const;
export const MaxContentWidth = 720;
