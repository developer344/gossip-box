import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { useCallback, useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import en from '../locales/en.json';
import { Plural, pluralForm } from './plurals';

/*
 The app's languages. Each one is a JSON file in src/locales, in the i18next v4 format: {{name}} is filled in, and
 a text that depends on a number has one entry per plural form of that language (_one, _few, _other…).
 English is the reference: `npm run check:locales` finds anything missing from the others.
 To add a language, add its file, list it here and in app.json (supportedLocales), and check its plurals.
*/

// Each file is only read once its language is used.
const TEXTS = {
  ar: () => require('../locales/ar.json'),
  be: () => require('../locales/be.json'),
  bg: () => require('../locales/bg.json'),
  bs: () => require('../locales/bs.json'),
  ca: () => require('../locales/ca.json'),
  cs: () => require('../locales/cs.json'),
  cy: () => require('../locales/cy.json'),
  da: () => require('../locales/da.json'),
  de: () => require('../locales/de.json'),
  el: () => require('../locales/el.json'),
  en: () => en,
  es: () => require('../locales/es.json'),
  'es-419': () => require('../locales/es-419.json'),
  et: () => require('../locales/et.json'),
  eu: () => require('../locales/eu.json'),
  fi: () => require('../locales/fi.json'),
  fr: () => require('../locales/fr.json'),
  ga: () => require('../locales/ga.json'),
  gl: () => require('../locales/gl.json'),
  hr: () => require('../locales/hr.json'),
  hu: () => require('../locales/hu.json'),
  is: () => require('../locales/is.json'),
  it: () => require('../locales/it.json'),
  ja: () => require('../locales/ja.json'),
  lb: () => require('../locales/lb.json'),
  lt: () => require('../locales/lt.json'),
  lv: () => require('../locales/lv.json'),
  mk: () => require('../locales/mk.json'),
  mt: () => require('../locales/mt.json'),
  nb: () => require('../locales/nb.json'),
  nl: () => require('../locales/nl.json'),
  pl: () => require('../locales/pl.json'),
  'pt-BR': () => require('../locales/pt-BR.json'),
  'pt-PT': () => require('../locales/pt-PT.json'),
  ro: () => require('../locales/ro.json'),
  ru: () => require('../locales/ru.json'),
  sk: () => require('../locales/sk.json'),
  sl: () => require('../locales/sl.json'),
  sq: () => require('../locales/sq.json'),
  'sr-Cyrl': () => require('../locales/sr-Cyrl.json'),
  'sr-Latn': () => require('../locales/sr-Latn.json'),
  sv: () => require('../locales/sv.json'),
  tr: () => require('../locales/tr.json'),
  uk: () => require('../locales/uk.json'),
  zh: () => require('../locales/zh.json'),
} satisfies Record<string, () => Record<string, string>>;

export type Language = keyof typeof TEXTS;

/** In the order the list shows them (by alphabet), each under its own name. */
export const LANGUAGES: { code: Language; name: string }[] = [
  { code: 'bs', name: 'Bosanski' },
  { code: 'ca', name: 'Català' },
  { code: 'cs', name: 'Čeština' },
  { code: 'cy', name: 'Cymraeg' },
  { code: 'da', name: 'Dansk' },
  { code: 'de', name: 'Deutsch' },
  { code: 'et', name: 'Eesti' },
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Español (España)' },
  { code: 'es-419', name: 'Español (Latinoamérica)' },
  { code: 'eu', name: 'Euskara' },
  { code: 'fr', name: 'Français' },
  { code: 'ga', name: 'Gaeilge' },
  { code: 'gl', name: 'Galego' },
  { code: 'hr', name: 'Hrvatski' },
  { code: 'is', name: 'Íslenska' },
  { code: 'it', name: 'Italiano' },
  { code: 'lv', name: 'Latviešu' },
  { code: 'lb', name: 'Lëtzebuergesch' },
  { code: 'lt', name: 'Lietuvių' },
  { code: 'hu', name: 'Magyar' },
  { code: 'mt', name: 'Malti' },
  { code: 'nl', name: 'Nederlands' },
  { code: 'nb', name: 'Norsk' },
  { code: 'pl', name: 'Polski' },
  { code: 'pt-BR', name: 'Português (Brasil)' },
  { code: 'pt-PT', name: 'Português (Portugal)' },
  { code: 'ro', name: 'Română' },
  { code: 'sq', name: 'Shqip' },
  { code: 'sk', name: 'Slovenčina' },
  { code: 'sl', name: 'Slovenščina' },
  { code: 'sr-Latn', name: 'Srpski (latinica)' },
  { code: 'fi', name: 'Suomi' },
  { code: 'sv', name: 'Svenska' },
  { code: 'tr', name: 'Türkçe' },
  { code: 'el', name: 'Ελληνικά' },
  { code: 'be', name: 'Беларуская' },
  { code: 'bg', name: 'Български' },
  { code: 'mk', name: 'Македонски' },
  { code: 'ru', name: 'Русский' },
  { code: 'sr-Cyrl', name: 'Српски (ћирилица)' },
  { code: 'uk', name: 'Українська' },
  { code: 'ar', name: 'العربية' },
  { code: 'ja', name: '日本語' },
  { code: 'zh', name: '简体中文' },
];

type Key = keyof typeof en;
type PluralKey = Key extends infer K ? (K extends `${infer Base}_other` ? Base : never) : never;
/** The name of a text. For one with plural forms, leave the form off and pass `count`. */
export type TextKey = Exclude<Key, `${PluralKey}_${Plural}`> | PluralKey;
export type Params = Record<string, string | number>;
export type Translate = (key: TextKey, params?: Params) => string;

export const isRtl = (language: Language) => language === 'ar';

/* ---------- which language ---------- */

/** The first of the phone's languages that the app has. */
function deviceLanguage(): Language {
  for (const { languageCode, regionCode, languageRegionCode, languageScriptCode } of getLocales()) {
    // For these two, the language's own region, not the phone's: a Brazilian living in Portugal still reads pt-BR.
    if (languageCode === 'es') return !languageRegionCode || languageRegionCode === 'ES' ? 'es' : 'es-419';
    if (languageCode === 'pt') return languageRegionCode === 'BR' ? 'pt-BR' : 'pt-PT';
    if (languageCode === 'no' || languageCode === 'nn') return 'nb'; // Norwegian
    if (languageCode === 'sr') return languageScriptCode === 'Latn' || regionCode === 'ME' ? 'sr-Latn' : 'sr-Cyrl';
    if (languageCode === 'cnr' || languageCode === 'sh') return 'sr-Latn'; // Montenegrin, Serbo-Croatian
    if (languageCode && languageCode in TEXTS) return languageCode as Language;
  }
  return 'en';
}

const KEY = 'gossipbox:language';

type State = { chosen: Language | null; language: Language; ready: boolean }; // chosen: null follows the phone
let state: State = { chosen: null, language: deviceLanguage(), ready: false };
const listeners = new Set<() => void>();

function show(chosen: Language | null) {
  const language = chosen ?? deviceLanguage();
  if (state.ready && chosen === state.chosen && language === state.language) return;
  state = { chosen, language, ready: true };
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    document.documentElement.lang = language;
    document.documentElement.dir = isRtl(language) ? 'rtl' : 'ltr';
  }
  listeners.forEach((l) => l());
}

AsyncStorage.getItem(KEY).then(
  (saved) => show(saved && saved in TEXTS ? (saved as Language) : null),
  () => show(null),
);
// Android lets people change the phone's language while the app is running.
AppState.addEventListener('change', (now) => {
  if (now === 'active' && state.ready) show(state.chosen);
});

export function setLanguage(chosen: Language | null) {
  show(chosen);
  (chosen ? AsyncStorage.setItem(KEY, chosen) : AsyncStorage.removeItem(KEY)).catch(() => {});
}

/* ---------- the texts ---------- */

function lookUp(language: Language, key: TextKey, params?: Params): string {
  const texts: Record<string, string> = TEXTS[language]();
  const count = params?.count;
  const form = typeof count === 'number' ? `${key}_${pluralForm(language, count)}` : key;
  const text = texts[form] ?? texts[`${key}_other`] ?? (en as Record<string, string>)[key] ?? key;
  return text.replace(/\{\{(\w+)\}\}/g, (all, name) => String(params?.[name] ?? all));
}

/** For code outside components. Components use useI18n, so they follow along when the language changes. */
export const t: Translate = (key, params) => lookUp(state.language, key, params);

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};

export function useI18n() {
  const { chosen, language, ready } = useSyncExternalStore(subscribe, () => state, () => state);
  const translate: Translate = useCallback((key, params) => lookUp(language, key, params), [language]);
  return { t: translate, language, chosen, ready, rtl: isRtl(language) };
}
