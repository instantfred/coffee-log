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
const ratioCalc = load('src/lib/ratio-calculator.ts', { '@/lib/domain': domain });

test('ratio presets and defaults adapt to each brew method', () => {
  assert.deepEqual(ratioCalc.getMethodRatioPresets('v60'), [15, 16, 17]);
  assert.deepEqual(ratioCalc.getMethodRatioPresets('french_press'), [15, 16, 18]);
  assert.deepEqual(ratioCalc.getMethodRatioPresets('espresso'), [2, 2.2, 2.5]);
  assert.deepEqual(ratioCalc.getMethodRatioPresets('cold_brew'), [8, 10, 12]);
  assert.equal(ratioCalc.getDefaultTargetRatio('v60'), 16);
  assert.equal(ratioCalc.getDefaultTargetRatio('french_press'), 16);
  assert.equal(ratioCalc.getDefaultTargetRatio('espresso'), 2.2);
});

test('computeWaterFromRatio rounds filter pours to whole grams and espresso yields to 0.1g', () => {
  assert.equal(ratioCalc.computeWaterFromRatio(18, 16), 288);
  assert.equal(ratioCalc.computeWaterFromRatio(18, 16.5), 297);
  assert.equal(ratioCalc.computeWaterFromRatio(15.4, 16), 246);
  assert.equal(ratioCalc.computeWaterFromRatio(18, 2.2), 39.6);
  assert.equal(ratioCalc.computeWaterFromRatio(0, 16), null);
  assert.equal(ratioCalc.computeWaterFromRatio(18, -2), null);
});

test('stepTargetRatio uses 0.5 steps for filter and 0.1 steps for espresso with bounds', () => {
  assert.equal(ratioCalc.stepTargetRatio(16, 1, 'v60'), 16.5);
  assert.equal(ratioCalc.stepTargetRatio(16, -1, 'v60'), 15.5);
  assert.equal(ratioCalc.stepTargetRatio(2.2, 1, 'espresso'), 2.3);
  assert.equal(ratioCalc.stepTargetRatio(2.2, -1, 'espresso'), 2.1);
  assert.equal(ratioCalc.stepTargetRatio(1, -1, 'espresso'), 1);
  assert.equal(ratioCalc.stepTargetRatio(30, 1, 'v60'), 30);
});

function setupRatingDb({ user = { id: 'owner' }, updatedRow = { id: 'brew-1' } } = {}) {
  let savedPayload = null;
  const filters = [];
  const revalidated = [];
  const db = {
    auth: { getUser: async () => ({ data: { user } }) },
    from(table) {
      assert.equal(table, 'brews');
      return {
        update(row) { savedPayload = row; return this; },
        eq(col, val) { filters.push([col, val]); return this; },
        select() { return this; },
        maybeSingle: async () => ({ data: updatedRow, error: null }),
      };
    },
  };
  const actions = load('src/app/(app)/brews/actions.ts', {
    '@/lib/domain': domain,
    '@/lib/supabase/server': { createClient: async () => db },
    'next/cache': { revalidatePath: (...args) => revalidated.push(args) },
    'next/navigation': { redirect(url) { throw new Error(`redirect:${url}`); } },
  });
  return { actions, saved: () => savedPayload, filters, revalidated };
}

test('rateBrew saves and clears valid 1-10 ratings scoped to owner', async () => {
  const ctx = setupRatingDb();
  const res = await ctx.actions.rateBrew('brew-1', 9);
  assert.equal(res.error, undefined);
  assert.deepEqual(ctx.saved(), { rating: 9 });
  assert.deepEqual(ctx.filters, [['id', 'brew-1'], ['user_id', 'owner']]);
  assert.ok(ctx.revalidated.some(([p]) => p === '/brews/brew-1'));
  assert.ok(ctx.revalidated.some(([p]) => p === '/analisis'));

  const clearCtx = setupRatingDb();
  const clearRes = await clearCtx.actions.rateBrew('brew-1', null);
  assert.equal(clearRes.error, undefined);
  assert.deepEqual(clearCtx.saved(), { rating: null });
});

test('rateBrew rejects invalid ratings, foreign rows, and unauthenticated users', async () => {
  for (const invalid of [0, 11, 8.5, -3]) {
    const ctx = setupRatingDb();
    const res = await ctx.actions.rateBrew('brew-1', invalid);
    assert.ok(res.error);
    assert.equal(ctx.saved(), null);
  }

  const missingCtx = setupRatingDb({ updatedRow: null });
  const missingRes = await missingCtx.actions.rateBrew('foreign-brew', 8);
  assert.ok(missingRes.error);

  const anonCtx = setupRatingDb({ user: null });
  await assert.rejects(anonCtx.actions.rateBrew('brew-1', 8), /redirect:\/login/);
});

test('QuickBrewRating renders interactive trigger for both unrated and rated brews', () => {
  const React = requireModule('react');
  const { renderToStaticMarkup } = requireModule('react-dom/server');
  const utils = load('src/lib/utils.ts');
  const { QuickBrewRating } = load('src/components/quick-brew-rating.tsx', {
    '@/app/(app)/brews/actions': { rateBrew: async () => ({}) },
    '@/lib/utils': utils,
  });

  const unratedHtml = renderToStaticMarkup(
    React.createElement(QuickBrewRating, {
      brewId: 'brew-1',
      initialRating: null,
      leading: React.createElement('span', null, 'V60'),
    }),
  );
  assert.ok(unratedHtml.includes('<button'));
  assert.ok(unratedHtml.includes('Sin calificar'));

  const ratedHtml = renderToStaticMarkup(
    React.createElement(QuickBrewRating, {
      brewId: 'brew-1',
      initialRating: 8,
      leading: React.createElement('span', null, 'V60'),
    }),
  );
  assert.ok(ratedHtml.includes('8'));
  assert.ok(ratedHtml.includes('/10'));
});
