import { describe, expect, it } from 'vitest';
import en from '../src/i18n/locales/en.json';
import ha from '../src/i18n/locales/ha.json';
import pcm from '../src/i18n/locales/pcm.json';

type Tree = { [k: string]: string | Tree };

function flatten(tree: Tree, prefix = ''): Record<string, string> {
  return Object.entries(tree).reduce<Record<string, string>>((acc, [k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    return typeof v === 'string' ? { ...acc, [key]: v } : { ...acc, ...flatten(v, key) };
  }, {});
}

const placeholders = (s: string) => [...s.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]).toSorted();

const base = flatten(en as Tree);

describe.each([
  ['Hausa', ha],
  ['Pidgin', pcm],
])('%s catalog', (_name, catalog) => {
  const flat = flatten(catalog as Tree);

  it('has exactly the keys English has', () => {
    expect(Object.keys(flat).toSorted()).toEqual(Object.keys(base).toSorted());
  });

  it('has no empty strings', () => {
    expect(Object.entries(flat).filter(([, v]) => v.trim() === '')).toEqual([]);
  });

  it('keeps the same {{placeholders}} as English in every string', () => {
    const mismatched = Object.keys(base).filter((k) => JSON.stringify(placeholders(flat[k] ?? '')) !== JSON.stringify(placeholders(base[k]!)));
    expect(mismatched).toEqual([]);
  });
});
