import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const requireModule = createRequire(import.meta.url);
const testDirectory = path.dirname(fileURLToPath(import.meta.url));

function load(file, mocks = {}) {
  const source = ts.transpileModule(
    fs.readFileSync(path.join(testDirectory, '..', file), 'utf8'),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
        jsx: ts.JsxEmit.ReactJSX,
      },
    },
  ).outputText;
  const exports = {};
  const fn = new Function('exports', 'require', source);
  fn(exports, (id) => (id in mocks ? mocks[id] : requireModule(id)));
  return exports;
}

const theme = load('src/lib/theme.ts');

test('normalizeThemePreference accepts latte, cold-brew, and auto with safe fallback', () => {
  assert.equal(theme.normalizeThemePreference('latte'), 'latte');
  assert.equal(theme.normalizeThemePreference('cold-brew'), 'cold-brew');
  assert.equal(theme.normalizeThemePreference('auto'), 'auto');
  assert.equal(theme.normalizeThemePreference(null), 'auto');
  assert.equal(theme.normalizeThemePreference('espresso-invalid'), 'auto');
});

test('resolveTheme maps explicit preferences and delegates auto to system dark mode', () => {
  assert.equal(theme.resolveTheme('latte', false), 'latte');
  assert.equal(theme.resolveTheme('latte', true), 'latte');
  assert.equal(theme.resolveTheme('cold-brew', false), 'cold-brew');
  assert.equal(theme.resolveTheme('cold-brew', true), 'cold-brew');
  assert.equal(theme.resolveTheme('auto', false), 'latte');
  assert.equal(theme.resolveTheme('auto', true), 'cold-brew');
});

function runPrePaintScript({ stored = null, systemDark = false, throwOnStorage = false } = {}) {
  const attrs = {};
  const metas = [{ content: '#7a4a26' }, { content: '#120e0c' }];
  const context = {
    localStorage: {
      getItem(key) {
        if (throwOnStorage) throw new Error('Blocked storage');
        assert.equal(key, theme.THEME_STORAGE_KEY);
        return stored;
      },
    },
    window: {
      matchMedia(query) {
        assert.equal(query, '(prefers-color-scheme: dark)');
        return { matches: systemDark };
      },
    },
    document: {
      documentElement: {
        setAttribute(k, v) {
          attrs[k] = v;
        },
      },
      querySelectorAll(selector) {
        assert.equal(selector, 'meta[name="theme-color"]');
        return metas.map((m) => ({
          setAttribute(k, v) {
            m[k] = v;
          },
        }));
      },
    },
  };
  vm.runInNewContext(theme.buildThemeInitScript(), context);
  return { attrs, metas };
}

test('pre-paint init script applies stored theme, auto OS detection, and updates all theme-color metas', () => {
  // Explicit Cold Brew overrides light OS
  const explicitCold = runPrePaintScript({ stored: 'cold-brew', systemDark: false });
  assert.equal(explicitCold.attrs['data-theme'], 'cold-brew');
  assert.equal(explicitCold.attrs['data-theme-preference'], 'cold-brew');
  assert.deepEqual(
    explicitCold.metas.map((m) => m.content),
    ['#120e0c', '#120e0c'],
  );

  // Explicit Latte overrides dark OS
  const explicitLatte = runPrePaintScript({ stored: 'latte', systemDark: true });
  assert.equal(explicitLatte.attrs['data-theme'], 'latte');
  assert.equal(explicitLatte.attrs['data-theme-preference'], 'latte');
  assert.deepEqual(
    explicitLatte.metas.map((m) => m.content),
    ['#7a4a26', '#7a4a26'],
  );

  // Unset preference defaults to auto and follows dark OS
  const autoDark = runPrePaintScript({ stored: null, systemDark: true });
  assert.equal(autoDark.attrs['data-theme'], 'cold-brew');
  assert.equal(autoDark.attrs['data-theme-preference'], 'auto');

  // Blocked localStorage fails gracefully without throwing
  assert.doesNotThrow(() => runPrePaintScript({ throwOnStorage: true }));
});

test('ThemeQuickSwitch and ThemeAppearanceCard render accessible 3-way radiogroups on SSR', () => {
  const React = requireModule('react');
  const { renderToStaticMarkup } = requireModule('react-dom/server');
  const utils = load('src/lib/utils.ts');
  const { ThemeQuickSwitch, ThemeAppearanceCard } = load(
    'src/components/theme-switcher.tsx',
    {
      '@/lib/theme': theme,
      '@/lib/utils': utils,
    },
  );

  const quickHtml = renderToStaticMarkup(React.createElement(ThemeQuickSwitch));
  assert.ok(quickHtml.includes('role="radiogroup"'));
  assert.ok(quickHtml.includes('Tema Latte'));
  assert.ok(quickHtml.includes('Tema Cold Brew'));
  assert.ok(quickHtml.includes('Tema Automático'));

  const cardHtml = renderToStaticMarkup(React.createElement(ThemeAppearanceCard));
  assert.ok(cardHtml.includes('Apariencia'));
  assert.ok(cardHtml.includes('Latte'));
  assert.ok(cardHtml.includes('Cold Brew'));
  assert.ok(cardHtml.includes('Automático'));
  assert.ok(cardHtml.includes('aria-checked="true"'));
});
