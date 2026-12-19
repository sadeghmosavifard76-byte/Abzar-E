export type ThemePaletteId =
  | 'emperor'
  | 'emerald'
  | 'navy'
  | 'burgundy'
  | 'cognac'
  | 'obsidian';

export interface ThemePaletteMeta {
  id: ThemePaletteId;
  name: string;
  mood: string;
  leatherHex: string;
  accentHex: string;
  lightBgHex: string;
  darkBgHex: string;
  themeColorLight: string;
  themeColorDark: string;
}

export const THEME_PALETTES: ThemePaletteMeta[] = [
  {
    id: 'emperor',
    name: 'امپراطور',
    mood: 'اسپرسو و طلا',
    leatherHex: '#2A1A10',
    accentHex: '#D99F45',
    lightBgHex: '#EFE5D8',
    darkBgHex: '#120B07',
    themeColorLight: '#22150D',
    themeColorDark: '#120B07',
  },
  {
    id: 'emerald',
    name: 'زمرد',
    mood: 'یشمی و شامپاین',
    leatherHex: '#102A21',
    accentHex: '#D4AF5A',
    lightBgHex: '#E6EEE9',
    darkBgHex: '#08120E',
    themeColorLight: '#0D221B',
    themeColorDark: '#08120E',
  },
  {
    id: 'navy',
    name: 'دربار',
    mood: 'سرمه‌ای و برنز',
    leatherHex: '#15243D',
    accentHex: '#DCA366',
    lightBgHex: '#E7EDF4',
    darkBgHex: '#090F1A',
    themeColorLight: '#101B2E',
    themeColorDark: '#090F1A',
  },
  {
    id: 'burgundy',
    name: 'زرشکی',
    mood: 'آلبالویی و عتیقه',
    leatherHex: '#36151C',
    accentHex: '#E0A75C',
    lightBgHex: '#F3E7E6',
    darkBgHex: '#14080B',
    themeColorLight: '#2B1117',
    themeColorDark: '#14080B',
  },
  {
    id: 'cognac',
    name: 'کنیاک',
    mood: 'عسلی و کهربا',
    leatherHex: '#462614',
    accentHex: '#E9AA4C',
    lightBgHex: '#F5EBDC',
    darkBgHex: '#160C06',
    themeColorLight: '#3B1F11',
    themeColorDark: '#160C06',
  },
  {
    id: 'obsidian',
    name: 'ابسیدین',
    mood: 'ذغالی و نقره',
    leatherHex: '#1F2329',
    accentHex: '#C5CED9',
    lightBgHex: '#EAEDF1',
    darkBgHex: '#0B0D10',
    themeColorLight: '#16191F',
    themeColorDark: '#0B0D10',
  },
];

export const VALID_PALETTES: ThemePaletteId[] = THEME_PALETTES.map((p) => p.id);

export function getPaletteMeta(id?: string): ThemePaletteMeta {
  return THEME_PALETTES.find((p) => p.id === id) || THEME_PALETTES[0];
}
