import { useColorScheme } from 'react-native';

// The example app's colours in one place. The playground is dark (app.json
// sets userInterfaceStyle to dark); the light set is the one the chat
// example's card uses. The logo is near-black on light and a warm off-white
// on dark, never pure black or white.
export const THEME = {
  light: { background: '#FAFAFA', text: '#141416', muted: '#8A8A8F', logo: '#191919' },
  dark: { background: '#0A0A0A', text: '#F5F5F5', muted: '#8E8E93', logo: '#F3F0E8' },
} as const;

export type Theme = (typeof THEME)['light' | 'dark'];

export function useTheme(): Theme {
  return useColorScheme() === 'light' ? THEME.light : THEME.dark;
}

// The logo's two sizes: the whole word in a header, the mark alone where
// space is short.
export const LOGO = { header: 32, compact: 24 } as const;
