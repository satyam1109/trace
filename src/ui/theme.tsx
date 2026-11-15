import React, { createContext, useContext } from 'react';
import { StyleSheet } from 'react-native';
// Shared blue surfaces keep the native app, browser and payment prompt aligned.
export const radii = { section: 18, control: 12, sheet: 20 } as const;
export const palettes = {
  light: {
    bg: '#EAF2FA',
    surface: '#D8E8F6',
    subtle: '#BED5EB',
    ink: '#102F4C',
    muted: '#3B5772',
    line: '#B7CEE3',
    navy: '#123B60',
    onNavy: '#F5FAFF',
    gold: '#175C9C',
    onAccent: '#FFFFFF',
    goldInk: '#144F85',
    goldSoft: '#C7DFF3',
    danger: '#A2333B',
    dangerSoft: '#F9E2E5',
    positive: '#236259',
    scrim: '#061F39A0',
    incomeSurface: '#D7EAF7',
    expenseSurface: '#C5DCF1',
    budgetSurface: '#CEDFF2',
    fundSurface: '#BED8EF',
    fundAltSurface: '#D3E5F5',
    fundThirdSurface: '#B3CDE7',
    activitySurface: '#E0EDF8',
    heroStart: '#0D3356',
    heroEnd: '#2D6B94',
    heroInk: '#F5FAFF',
    heroMuted: '#D7E9F8',
  },
  dark: {
    bg: '#0B2845',
    surface: '#173D5E',
    subtle: '#2B5576',
    ink: '#F0F7FF',
    muted: '#BFD8EE',
    line: '#386183',
    navy: '#123653',
    onNavy: '#F0F7FF',
    gold: '#B6DCFF',
    onAccent: '#0B2C4B',
    goldInk: '#B6DCFF',
    goldSoft: '#234D70',
    danger: '#FFB9BF',
    dangerSoft: '#583541',
    positive: '#AFE0D6',
    scrim: '#031322B8',
    incomeSurface: '#174261',
    expenseSurface: '#205071',
    budgetSurface: '#1C456A',
    fundSurface: '#25577B',
    fundAltSurface: '#1B4668',
    fundThirdSurface: '#2C5E80',
    activitySurface: '#133751',
    heroStart: '#103859',
    heroEnd: '#2D6B94',
    heroInk: '#F5FAFF',
    heroMuted: '#D7E9F8',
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
    fontSize: 19,
    lineHeight: 26,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  title: {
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
