export type Plural = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other';

/**
 * Which form of a word goes with a whole number, following the Unicode CLDR rules. (Not every phone's JavaScript
 * engine has Intl.PluralRules.)
 */
export function pluralForm(language: string, n: number): Plural {
  const d = n % 10;
  const h = n % 100;
  const few = d >= 2 && d <= 4 && (h < 12 || h > 14); // the Slavic 2-4, 22-24…
  switch (language) {
    case 'ja':
    case 'zh':
      return 'other';
    case 'ar':
      if (n === 0) return 'zero';
      if (n === 1) return 'one';
      if (n === 2) return 'two';
      return h >= 3 && h <= 10 ? 'few' : h >= 11 ? 'many' : 'other';
    case 'ru':
    case 'uk':
    case 'be':
      if (d === 1 && h !== 11) return 'one';
      return few ? 'few' : 'many';
    case 'hr':
    case 'bs':
    case 'sr-Latn':
    case 'sr-Cyrl':
      if (d === 1 && h !== 11) return 'one';
      return few ? 'few' : 'other';
    case 'pl':
      if (n === 1) return 'one';
      return few ? 'few' : 'many';
    case 'cs':
    case 'sk':
      if (n === 1) return 'one';
      return n >= 2 && n <= 4 ? 'few' : 'other';
    case 'sl':
      if (h === 1) return 'one';
      if (h === 2) return 'two';
      return h === 3 || h === 4 ? 'few' : 'other';
    case 'mk':
    case 'is':
      return d === 1 && h !== 11 ? 'one' : 'other';
    case 'lt':
      if (h >= 11 && h <= 19) return 'other';
      return d === 1 ? 'one' : d >= 2 ? 'few' : 'other';
    case 'lv':
      if (d === 0 || (h >= 11 && h <= 19)) return 'zero';
      return d === 1 ? 'one' : 'other';
    case 'ga':
      if (n === 1) return 'one';
      if (n === 2) return 'two';
      return n >= 3 && n <= 6 ? 'few' : n >= 7 && n <= 10 ? 'many' : 'other';
    case 'cy':
      return ({ 0: 'zero', 1: 'one', 2: 'two', 3: 'few', 6: 'many' } as Record<number, Plural>)[n] ?? 'other';
    case 'mt':
      if (n === 1) return 'one';
      if (n === 2) return 'two';
      return n === 0 || (h >= 3 && h <= 10) ? 'few' : h >= 11 && h <= 19 ? 'many' : 'other';
    case 'ro':
      if (n === 1) return 'one';
      return n === 0 || (h >= 1 && h <= 19) ? 'few' : 'other';
    case 'fr':
    case 'pt-BR':
      return n <= 1 ? 'one' : 'other';
    default:
      return n === 1 ? 'one' : 'other';
  }
}
