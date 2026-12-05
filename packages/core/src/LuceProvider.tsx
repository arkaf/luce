import { createContext, useContext, type ReactNode } from 'react';
import type { SkTypeface } from '@shopify/react-native-skia';

type LuceContextValue = {
  /** The typeface Skia-drawn text uses when a component is given no font. */
  typeface?: SkTypeface;
};

const LuceContext = createContext<LuceContextValue>({});

export type LuceProviderProps = LuceContextValue & { children: ReactNode };

/**
 * Optional. Gives every Luce component a typeface for the text it draws
 * with Skia (ShimmerText, and anything built on it), so they
 * match the app's own font. Required on web, where Skia cannot look up
 * system fonts.
 *
 *   const typeface = useTypeface(require('./Inter-SemiBold.ttf'));
 *   <LuceProvider typeface={typeface ?? undefined}>…</LuceProvider>
 */
export function LuceProvider({ typeface, children }: LuceProviderProps) {
  return <LuceContext.Provider value={{ typeface }}>{children}</LuceContext.Provider>;
}

export function useLuce() {
  return useContext(LuceContext);
}
