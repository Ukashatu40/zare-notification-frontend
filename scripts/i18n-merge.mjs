// Usage: node scripts/i18n-merge.mjs fragment.json
// A fragment is { "en": {...}, "ha": {...}, "pcm": {...} }; each is deep-merged into src/i18n/locales/<lng>.json.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const merge = (a, b) => {
  for (const [k, v] of Object.entries(b)) {
    a[k] = v && typeof v === 'object' && !Array.isArray(v) ? merge(a[k] ?? {}, v) : v;
  }
  return a;
};
const fragment = JSON.parse(readFileSync(process.argv[2], 'utf8'));
for (const lng of ['en', 'ha', 'pcm']) {
  const file = new URL(`../src/i18n/locales/${lng}.json`, import.meta.url);
  const current = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  writeFileSync(file, JSON.stringify(merge(current, fragment[lng] ?? {}), null, 2) + '\n');
}
