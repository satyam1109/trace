import { palettes, type Palette } from './theme';
/** Compatibility for earlier design previews. Live screens use useTheme(). */
export const dashboardColors: Palette = palettes.dark;
export function activityPalette(dark: boolean): Palette {
  const palette = dark ? palettes.dark : palettes.light;
  return {
    ...palette,
    bg: palette.activitySurface,
    surface: palette.activitySurface,
  };
}
