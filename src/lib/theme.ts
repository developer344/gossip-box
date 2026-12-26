import { Platform } from 'react-native';

// Late-night party palette: deep plum room, kraft-cardboard box, cream paper slips.
export const C = {
  bg: '#1B1020',
  bgRaised: '#2A1A31',
  line: '#3D2847',
  ink: '#FBEFF5',
  inkSoft: '#C7B2CF',
  inkFaint: '#8E7898',
  accent: '#FF4F8B', // hot pink: main actions
  accentInk: '#FFFFFF',
  gold: '#FFC857', // host things
  kraft: '#C98F57',
  kraftDark: '#9A6538',
  kraftShadow: '#6E4424',
  paper: '#FFF6E3',
  paperLine: '#EADBC0',
  paperInk: '#2B1B12',
  danger: '#FF6B6B',
};

// The handwriting has Latin and Cyrillic letters. Phones pick a clean font for the rest by themselves; browsers would
// pick an old-fashioned one, so they are told.
const withFallback = (font: string) => (Platform.OS === 'web' ? `${font}, system-ui, sans-serif` : font);

export const F = {
  hand: withFallback('Caveat_700Bold'),
  handLight: withFallback('Caveat_400Regular'),
};
