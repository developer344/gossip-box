// Checks the translations in src/locales against English, and that every message the server can send has a
// translation. Run with:  npm run check:locales

import { readFileSync, readdirSync } from 'node:fs';
import { pluralForm } from '../src/lib/plurals.ts';

const dir = new URL('../src/locales/', import.meta.url);
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const load = (file) => JSON.parse(readFileSync(new URL(file, dir), 'utf8'));
const holes = (text) => [...new Set(text.match(/\{\{\w+\}\}/g) ?? [])].sort().join(' ');
const problems = [];

const en = load('en.json');
const plurals = Object.keys(en).filter((k) => k.endsWith('_other')).map((k) => k.slice(0, -'_other'.length));
const isPlural = (key) => plurals.some((p) => key.startsWith(`${p}_`));
const files = readdirSync(dir).filter((f) => f.endsWith('.json'));

for (const file of files) {
  const language = file.slice(0, -'.json'.length);
  const texts = load(file);
  const forms = new Set(['other', ...Array.from({ length: 200 }, (_, n) => pluralForm(language, n))]);
  const expected = new Map(Object.entries(en).filter(([k]) => !isPlural(k)));
  for (const p of plurals) for (const form of forms) expected.set(`${p}_${form}`, en[`${p}_other`]);

  for (const [key, english] of expected) {
    if (!texts[key]?.trim()) problems.push(`${file}: ${key} is missing`);
    // Forms for one exact number may spell it out ("one slip") instead of using {{count}}.
    else if (holes(texts[key]) !== holes(english) && !/_(zero|one|two)$/.test(key))
      problems.push(`${file}: ${key} should use ${holes(english) || 'no {{placeholders}}'}`);
  }
  for (const key of Object.keys(texts)) if (!expected.has(key)) problems.push(`${file}: ${key} isn't used`);
}

const known = read('../src/lib/errors.ts');
const server = ['validate', 'boxes', 'socket', 'actions/membership', 'actions/safety', 'actions/settings', 'actions/slips'];
const internal = ['Bad device token.', 'Say hello first.', 'Unknown reaction.']; // people never get to see these
for (const name of server) {
  const code = read(`../server/${name}.ts`);
  for (const [, , message] of code.matchAll(/(?:fail\(|error: )(['"])((?:(?!\1).)+)\1/g)) {
    if (!internal.includes(message) && !known.includes(message)) problems.push(`server/${name}.ts: “${message}” isn't in src/lib/errors.ts`);
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`${files.length} languages, ${Object.keys(en).length} texts: all complete.`);
