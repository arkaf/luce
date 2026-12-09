import { useColorScheme } from 'react-native';

// The example app's colours in one place, light and dark: it follows the
// phone's appearance (app.json: userInterfaceStyle automatic), as the
// components do on their own. The logo is near-black on light and a warm
// off-white on dark, never pure black or white. `chat` is the chat
// example's screen.
export const THEME = {
  light: {
    background: '#FAFAFA', text: '#141416', muted: '#8A8A8F', logo: '#191919',
    stage: '#EFEFF1', field: '#FFFFFF', fieldText: '#1C1C1E', placeholder: '#8E8E93', button: '#141416', buttonText: '#FFFFFF',
    chat: { screen: '#FAFAFA', frame: '#FFFFFF', crop: '#F4F4F5', frost: '#FFFFFFD9', frostLine: '#FFFFFF', name: '#141416', pulse: '#A5A5AA', status: '#8A8A8F', text: '#141416', me: '#E9EAEE', them: '#F0F0F2', dot: '#7C7C82' },
  },
  dark: {
    background: '#0A0A0A', text: '#F5F5F5', muted: '#8E8E93', logo: '#F3F0E8',
    stage: '#141414', field: '#1C1C1E', fieldText: '#FFFFFF', placeholder: '#636366', button: '#FFFFFF', buttonText: '#000000',
    chat: { screen: '#000000', frame: '#2C2C2E', crop: '#1C1C1E', frost: '#2C2C2ED9', frostLine: '#FFFFFF1F', name: '#F5F5F5', pulse: '#6E6E73', status: '#8E8E93', text: '#F5F5F5', me: '#2C2C2E', them: '#1C1C1E', dot: '#A1A1A6' },
  },
} as const;

export type Theme = (typeof THEME)['light' | 'dark'];

export function useTheme(): Theme {
  return useColorScheme() === 'light' ? THEME.light : THEME.dark;
}

// The logo's two sizes: the whole word in a header, the mark alone where
// space is short.
export const LOGO = { header: 32, compact: 24 } as const;
