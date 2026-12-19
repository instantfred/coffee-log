import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const requireModule = createRequire(import.meta.url);
const testDirectory = path.dirname(fileURLToPath(import.meta.url));

function load(file, mocks = {}) {
  const source = ts.transpileModule(fs.readFileSync(path.join(testDirectory, '..', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const exports = {};
  const fn = new Function('exports', 'require', source);
  fn(exports, (id) => (id in mocks ? mocks[id] : requireModule(id)));
  return exports;
}

const domain = load('src/lib/domain.ts');
const favLib = load('src/lib/favorite-methods.ts', { '@/lib/domain': domain });

test('infers user methods automatically from brew history when unconfigured', () => {
  const result = favLib.resolveFavoriteMethods({
    stored: undefined,
    recentMethods: ['french_press', 'v60', 'french_press', 'v60', 'v60'],
  });
  assert.equal(result.isConfigured, false);
  assert.deepEqual(result.methods, ['v60', 'french_press']);
  assert.equal(result.defaultMethod, 'french_press');
});

test('caps inferred methods at top 3 by frequency with recency tie-breaker', () => {
  const result = favLib.resolveFavoriteMethods({
    stored: null,
    recentMethods: ['chemex', 'aeropress', 'french_press', 'v60', 'v60', 'french_press'],
  });
  assert.deepEqual(result.methods, ['v60', 'chemex', 'french_press']);
  assert.equal(result.defaultMethod, 'chemex');
});

test('falls back to starter methods for brand-new users with no history', () => {
  const result = favLib.resolveFavoriteMethods({ stored: undefined, recentMethods: [] });
  assert.equal(result.isConfigured, false);
  assert.deepEqual(result.methods, ['v60', 'french_press', 'aeropress']);
  assert.equal(result.defaultMethod, 'v60');
});

test('configured favorites override history and ignore occasional last brew for defaultMethod', () => {
  const result = favLib.resolveFavoriteMethods({
    stored: ['french_press', 'v60', 'unknown_method', 'v60'],
    recentMethods: ['siphon', 'french_press', 'v60'],
  });
  assert.equal(result.isConfigured, true);
  assert.deepEqual(result.methods, ['v60', 'french_press']);
  assert.equal(result.defaultMethod, 'v60');

  const matchingLatest = favLib.resolveFavoriteMethods({
    stored: ['french_press', 'v60'],
    recentMethods: ['french_press', 'v60'],
  });
  assert.equal(matchingLatest.defaultMethod, 'french_press');
});

test('saveFavoriteMethods validates, authenticates, deduplicates and persists in user metadata', async () => {
  let updatedPayload = null;
  const revalidated = [];
  const db = {
    auth: {
      getUser: async () => ({ data: { user: { id: 'owner' } } }),
      updateUser: async (payload) => {
        updatedPayload = payload;
        return { data: {}, error: null };
      },
    },
  };
  const actions = load('src/app/(app)/methods/actions.ts', {
    '@/lib/favorite-methods': favLib,
    '@/lib/supabase/server': { createClient: async () => db },
    'next/cache': { revalidatePath: (...args) => revalidated.push(args) },
    'next/navigation': { redirect(url) { throw new Error(`redirect:${url}`); } },
  });

  const emptyResult = await actions.saveFavoriteMethods([]);
  assert.ok(emptyResult.error);
  assert.equal(updatedPayload, null);

  const invalidResult = await actions.saveFavoriteMethods(['not_a_method']);
  assert.ok(invalidResult.error);
  assert.equal(updatedPayload, null);

  const okResult = await actions.saveFavoriteMethods(['french_press', 'v60', 'french_press', 'bogus']);
  assert.equal(okResult.error, undefined);
  assert.deepEqual(okResult.methods, ['v60', 'french_press']);
  assert.deepEqual(updatedPayload, { data: { favorite_methods: ['v60', 'french_press'] } });
  assert.ok(revalidated.some(([p]) => p === '/methods'));
  assert.ok(revalidated.some(([p]) => p === '/brews'));
});

test('saveFavoriteMethods redirects unauthenticated requests to login', async () => {
  const db = {
    auth: {
      getUser: async () => ({ data: { user: null } }),
    },
  };
  const actions = load('src/app/(app)/methods/actions.ts', {
    '@/lib/favorite-methods': favLib,
    '@/lib/supabase/server': { createClient: async () => db },
    'next/cache': { revalidatePath() {} },
    'next/navigation': { redirect(url) { throw new Error(`redirect:${url}`); } },
  });

  await assert.rejects(actions.saveFavoriteMethods(['v60']), /redirect:\/login/);
});

test('MethodPicker renders only favorite pills plus occasional selection when editing or picking non-favorite', () => {
  const React = requireModule('react');
  const { renderToStaticMarkup } = requireModule('react-dom/server');
  const utils = load('src/lib/utils.ts');
  const methodIcon = load('src/components/method-icon.tsx', { '@/lib/utils': utils });
  const { MethodPicker } = load('src/components/method-picker.tsx', {
    '@/app/(app)/methods/actions': { saveFavoriteMethods: async () => ({}) },
    '@/components/method-icon': methodIcon,
    '@/lib/domain': domain,
    '@/lib/favorite-methods': favLib,
    '@/lib/utils': utils,
  });

  const standardHtml = renderToStaticMarkup(
    React.createElement(MethodPicker, {
      value: 'v60',
      onChange: () => {},
      initialFavorites: ['v60', 'french_press'],
    }),
  );
  assert.ok(standardHtml.includes('value="v60"'));
  assert.ok(standardHtml.includes('value="french_press"'));
  assert.equal(standardHtml.includes('value="turkish"'), false);
  assert.ok(standardHtml.includes('Otro'));

  const occasionalHtml = renderToStaticMarkup(
    React.createElement(MethodPicker, {
      value: 'chemex',
      onChange: () => {},
      initialFavorites: ['v60', 'french_press'],
    }),
  );
  assert.ok(occasionalHtml.includes('value="chemex"'));
  assert.ok(occasionalHtml.includes('ocasional'));
});
