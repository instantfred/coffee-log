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
const brewRecipe = load('src/lib/brew-recipe.ts');
const favRecipes = load('src/lib/favorite-recipes.ts', {
  '@/lib/domain': domain,
  '@/lib/brew-recipe': brewRecipe,
});

const sampleBrews = [
  {
    id: 'b1',
    coffee_id: 'c1',
    coffee: { id: 'c1', name: 'Geisha Lavado', roaster: 'Café Unido', process: 'Lavado' },
    method: 'v60',
    brewed_at: '2026-12-18T08:00:00.000Z',
    dose_g: 18,
    water_g: 288,
    ratio: 16,
    water_temp_c: 93,
    total_time_seconds: 165,
    grinder_id: 'g1',
    grinder_name: 'C2',
    grind_clicks: 24,
    grind_size: null,
    rating: 9,
    flavor_notes: 'Jazmín, cítrico',
    comments: 'Muy limpia',
    is_favorite: true,
    recipe_label: 'Dulce y floral',
  },
  {
    id: 'b2',
    coffee_id: 'c1',
    coffee: { id: 'c1', name: 'Geisha Lavado', roaster: 'Café Unido', process: 'Lavado' },
    method: 'v60',
    brewed_at: '2026-12-19T08:00:00.000Z',
    dose_g: 18,
    water_g: 252,
    ratio: 14,
    water_temp_c: 91,
    total_time_seconds: 150,
    grinder_id: 'g1',
    grinder_name: 'C2',
    grind_clicks: 21,
    grind_size: null,
    rating: 8,
    flavor_notes: 'Durazno, miel',
    comments: 'Con hielo',
  },
  {
    id: 'b3',
    coffee_id: 'c2',
    coffee: { id: 'c2', name: 'Pacamara Natural', roaster: 'Hartmann', process: 'Natural' },
    method: 'siphon',
    brewed_at: '2026-12-15T08:00:00.000Z',
    dose_g: 20,
    water_g: 320,
    ratio: 16,
    water_temp_c: 94,
    total_time_seconds: 120,
    grinder_id: null,
    grinder_name: null,
    grind_clicks: null,
    grind_size: 'Media',
    rating: null,
    flavor_notes: 'Arándano',
    comments: null,
  },
];

test('keeps multiple distinct favorite recipes for the same coffee and method', () => {
  let list = [];
  list = favRecipes.upsertFavoriteRecipe(list, 'b2', 'En hielo');
  list = favRecipes.upsertFavoriteRecipe(list, 'b1', 'Dulce y floral');
  // Updating label of b2 keeps both b1 and b2 without duplicating
  list = favRecipes.upsertFavoriteRecipe(list, 'b2', 'Japonés con hielo');
  assert.equal(list.length, 2);

  const consolidated = favRecipes.consolidateSavedRecipes(sampleBrews, list, {
    activeCoffees: [{ id: 'c1' }],
    activeGrinders: [{ id: 'g1', grind_type: 'clicks', archived: false }],
  });
  // Sorted by highest rating first (b1 = 9, b2 = 8)
  assert.deepEqual(consolidated.map((r) => [r.id, r.label]), [
    ['b1', 'Dulce y floral'],
    ['b2', 'Japonés con hielo'],
  ]);

  const matchingForC1 = favRecipes.filterMatchingRecipesForDraft(consolidated, 'v60', 'c1');
  assert.equal(matchingForC1.length, 2);
});

test('finished coffee recipes do not leak as generic recipes into other coffees', () => {
  const list = favRecipes.upsertFavoriteRecipe([], 'b1', 'Geisha favorita');
  const consolidated = favRecipes.consolidateSavedRecipes(sampleBrews, list, {
    activeCoffees: [{ id: 'c2' }], // c1 is finished/absent
    activeGrinders: [{ id: 'g1', grind_type: 'clicks', archived: false }],
  });
  assert.equal(consolidated[0].coffee_id, 'c1');
  assert.equal(consolidated[0].coffee_available, false);
  // Selecting c2 in New Brew must NOT suggest c1's recipe
  assert.deepEqual(favRecipes.filterMatchingRecipesForDraft(consolidated, 'v60', 'c2'), []);
});

test('filterBrews performs accent-insensitive Spanish search and combines filters', () => {
  const labels = { b2: 'Japones con hielo' };
  // Accent-insensitive search: "citrico" matches "cítrico", "sifon" matches "Sifón"
  assert.deepEqual(
    favRecipes.filterBrews(sampleBrews, { query: 'citrico' }).map((b) => b.id),
    ['b1'],
  );
  assert.deepEqual(
    favRecipes.filterBrews(sampleBrews, { query: 'sifon' }).map((b) => b.id),
    ['b3'],
  );
  assert.deepEqual(
    favRecipes.filterBrews(sampleBrews, { query: 'japones', recipeLabelsById: labels }).map((b) => b.id),
    ['b2'],
  );
  // Combined quality filters
  assert.deepEqual(
    favRecipes.filterBrews(sampleBrews, { quality: 'unrated' }).map((b) => b.id),
    ['b3'],
  );
  assert.deepEqual(
    favRecipes.filterBrews(sampleBrews, { method: 'v60', quality: 'top' }).map((b) => b.id),
    ['b1', 'b2'],
  );
});

test('extractFavoritesFromBrews reads database columns and trims labels', () => {
  const extracted = favRecipes.extractFavoritesFromBrews([
    ...sampleBrews,
    { id: 'b2', is_favorite: true, recipe_label: '  En hielo  ' },
  ]);
  assert.deepEqual(extracted, [
    { id: 'b1', label: 'Dulce y floral' },
    { id: 'b2', label: 'En hielo' },
  ]);
});

test('setFavoriteRecipe updates public.brews scoped to owner, clears label on unpin, and reports missing migration', async () => {
  let updatedPayload = null;
  let filters = [];
  let mockRow = { id: 'b2', is_favorite: true, recipe_label: 'En hielo' };
  let mockError = null;

  const db = {
    auth: {
      getUser: async () => ({
        data: { user: { id: 'owner' } },
      }),
    },
    from(table) {
      assert.equal(table, 'brews');
      return {
        update(payload) {
          updatedPayload = payload;
          filters = [];
          return this;
        },
        eq(col, val) {
          filters.push([col, val]);
          return this;
        },
        select() {
          return this;
        },
        maybeSingle: async () => ({ data: mockRow, error: mockError }),
      };
    },
  };

  const actions = load('src/app/(app)/brews/recipe-actions.ts', {
    '@/lib/favorite-recipes': favRecipes,
    '@/lib/supabase/server': { createClient: async () => db },
    'next/cache': { revalidatePath() {} },
    'next/navigation': { redirect(url) { throw new Error(`redirect:${url}`); } },
  });

  // Bookmarking without explicit label preserves existing recipe_label column
  const pinOnly = await actions.setFavoriteRecipe('b2', true);
  assert.equal(pinOnly.error, undefined);
  assert.deepEqual(updatedPayload, { is_favorite: true });
  assert.deepEqual(filters, [['id', 'b2'], ['user_id', 'owner']]);

  // Saving with label trims and updates recipe_label
  const withLabel = await actions.setFavoriteRecipe('b2', true, '  En hielo  ');
  assert.equal(withLabel.error, undefined);
  assert.deepEqual(updatedPayload, { is_favorite: true, recipe_label: 'En hielo' });

  // Unbookmarking resets is_favorite=false and clears recipe_label=null
  mockRow = { id: 'b2', is_favorite: false, recipe_label: null };
  const unpin = await actions.setFavoriteRecipe('b2', false);
  assert.equal(unpin.error, undefined);
  assert.deepEqual(updatedPayload, { is_favorite: false, recipe_label: null });

  // Foreign or missing row returns error
  mockRow = null;
  const foreignRes = await actions.setFavoriteRecipe('foreign', true, 'Robada');
  assert.ok(foreignRes.error);

  // Unapplied 0005 migration surfaces clear message
  mockError = { code: 'PGRST204', message: 'column not found' };
  const unmigratedRes = await actions.setFavoriteRecipe('b2', true);
  assert.ok(unmigratedRes.error.includes('0005_favorite_recipes.sql'));
});

test('SavedRecipesSlider renders snap carousel when multiple recipes exist for a combination', () => {
  const React = requireModule('react');
  const { renderToStaticMarkup } = requireModule('react-dom/server');
  const utils = load('src/lib/utils.ts');
  const { SavedRecipesSlider } = load('src/components/saved-recipes-slider.tsx', {
    '@/lib/domain': domain,
    '@/lib/utils': utils,
  });

  const consolidated = favRecipes.consolidateSavedRecipes(
    sampleBrews,
    [
      { id: 'b1', label: 'Dulce y floral' },
      { id: 'b2', label: 'Con hielo' },
    ],
  );

  const html = renderToStaticMarkup(
    React.createElement(SavedRecipesSlider, {
      recipes: consolidated,
      appliedId: 'b1',
      showCoffeeName: false,
      onApply: () => {},
    }),
  );

  assert.ok(html.includes('snap-x'));
  assert.ok(html.includes('1/2'));
  assert.ok(html.includes('Dulce y floral'));
  assert.ok(html.includes('Con hielo'));
  assert.ok(html.includes('Aplicada'));
  assert.ok(html.includes('Usar receta'));
});
