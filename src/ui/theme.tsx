import React, { createContext, useContext } from 'react';
import { Platform, StyleSheet } from 'react-native';
// Carbon + Cobalt: neutral surfaces, cobalt emphasis and silver highlights.
export const radii = { section: 18, control: 12, sheet: 20 } as const;
export const fonts = {
  display: Platform.select({
    android: 'serif',
    ios: 'Georgia',
    web: 'Georgia, serif',
    default: 'serif',
  }),
};
export const palettes = {
  light: {
    bg: '#F5F7FC',
    surface: '#FFFFFF',
    subtle: '#E5EAF6',
    ink: '#142441',
    muted: '#4C5B73',
    line: '#CCD4E4',
    navy: '#172136',
    onNavy: '#F5F8FF',
    gold: '#2352C5',
    onAccent: '#FFFFFF',
    goldInk: '#234BAC',
    goldSoft: '#E3EAFC',
    danger: '#A53542',
    dangerSoft: '#FAE6EA',
    positive: '#234BAC',
    scrim: '#0C152B99',
    incomeSurface: '#FFFFFF',
    expenseSurface: '#EDF2FC',
    budgetSurface: '#E9EFFB',
    fundSurface: '#E5EBF7',
    fundAltSurface: '#F0F3FA',
    fundThirdSurface: '#E2E9F7',
    activitySurface: '#FFFFFF',
    heroStart: '#293D68',
    heroMiddle: '#203151',
    heroEnd: '#172136',
    heroInk: '#F0F4FC',
    heroMuted: '#DEE7FA',
  },
  dark: {
    bg: '#11141A',
    surface: '#1E242F',
    subtle: '#2A303D',
    ink: '#F0F4FC',
    muted: '#BBC6D8',
    line: '#384458',
    navy: '#172136',
    onNavy: '#F0F4FC',
    gold: '#ACC2FF',
    onAccent: '#142441',
    goldInk: '#ACC2FF',
    goldSoft: '#293958',
    danger: '#FFB7BE',
    dangerSoft: '#402830',
    positive: '#ACC2FF',
    scrim: '#080D17B8',
    incomeSurface: '#1E242F',
    expenseSurface: '#202936',
    budgetSurface: '#273349',
    fundSurface: '#1E242F',
    fundAltSurface: '#242D3C',
    fundThirdSurface: '#273349',
    activitySurface: '#171D27',
    heroStart: '#293D68',
    heroMiddle: '#203151',
    heroEnd: '#172136',
    heroInk: '#F0F4FC',
    heroMuted: '#DEE7FA',
  },
};
export type Palette = typeof palettes.light;
export const ThemeContext = createContext<{ colors: Palette; dark: boolean }>({
  colors: palettes.light,
  dark: false,
});
export const useTheme = () => useContext(ThemeContext);
export const ui = StyleSheet.create({
  fill: { flex: 1 },
  page: { flex: 1 },
  body: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28, gap: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  spread: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  card: { padding: 18, borderRadius: radii.section, borderWidth: 1, gap: 14 },
  text: { fontSize: 15, lineHeight: 22 },
  label: { fontSize: 12, lineHeight: 18, fontWeight: '500' },
  heading: {
    fontFamily: fonts.display,
    fontSize: 19,
    lineHeight: 26,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 25,
    lineHeight: 32,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  amount: {
    fontSize: 44,
    lineHeight: 54,
    fontWeight: '700',
    letterSpacing: -1.3,
    fontVariant: ['tabular-nums'],
  },
  field: {
    paddingHorizontal: 15,
    paddingVertical: 13,
    borderRadius: radii.control,
    borderWidth: 1,
    minHeight: 52,
    fontSize: 15,
    lineHeight: 22,
  },
  button: {
    paddingVertical: 14,
    paddingHorizontal: 18,
    minHeight: 50,
    borderRadius: radii.control,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  buttonText: { fontWeight: '700', fontSize: 15, lineHeight: 22 },
  setting: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 15,
    borderBottomWidth: 1,
  },
  iconBox: {
    height: 42,
    width: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: radii.control,
    minHeight: 40,
    justifyContent: 'center',
  },
  section: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    gap: 12,
  },
  modalScrim: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    maxHeight: '94%',
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    overflow: 'hidden',
  },
  sheetHeader: {
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  close: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
  },
  formBody: { padding: 20, paddingTop: 12, paddingBottom: 32, gap: 18 },
  error: { padding: 14, borderRadius: 14 },
});
export function Theme({
  dark,
  children,
}: {
  dark: boolean;
  children: React.ReactNode;
}) {
  return (
    <ThemeContext.Provider
      value={{ colors: dark ? palettes.dark : palettes.light, dark }}
    >
      {children}
    </ThemeContext.Provider>
  );
}
