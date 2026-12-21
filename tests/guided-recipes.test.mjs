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
  const source = ts.transpileModule(
    fs.readFileSync(path.join(testDirectory, '..', file), 'utf8'),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
      },
    },
  ).outputText;
  const exports = {};
  const fn = new Function('exports', 'require', source);
  fn(exports, (id) => (id in mocks ? mocks[id] : requireModule(id)));
  return exports;
}

const guided = load('src/lib/guided-recipes.ts');

test('V60 includes Clásica, Switch, 4:6 Kasuya, and Rápida recipes', () => {
  assert.equal(guided.hasGuidedRecipes('v60'), true);
  assert.equal(guided.hasGuidedRecipes('espresso'), false);

  const v60Recipes = guided.getGuidedRecipesForMethod('v60');
  const ids = v60Recipes.map((r) => r.id);
  assert.deepEqual(ids, ['v60-classic', 'v60-switch', 'v60-46', 'v60-quick']);

  const switchRecipe = v60Recipes.find((r) => r.id === 'v60-switch');
  assert.equal(switchRecipe.usesSwitch, true);
  assert.ok(switchRecipe.steps.some((s) => s.valve === 'open'));
  assert.ok(switchRecipe.steps.some((s) => s.valve === 'closed'));
});

test('resolveGuidedSteps scales water targets accurately to any total water weight', () => {
  const classic = guided.getGuidedRecipesForMethod('v60')[0];
  const steps = guided.resolveGuidedSteps(classic, 300, 94);

  assert.equal(steps[0].targetWaterG, 60);
  assert.equal(steps[0].instruction, 'Vierte hasta 60g');
  assert.equal(steps[1].targetWaterG, 180);
  assert.equal(steps[2].pourDeltaG, 0);
  assert.equal(steps[steps.length - 1].targetWaterG, 300);
  assert.equal(steps[0].resolvedTempC, 94);
});

test('getGuidedProgress interpolates live water and advances steps cleanly', () => {
  const switchRecipe = guided
    .getGuidedRecipesForMethod('v60')
    .find((r) => r.id === 'v60-switch');
  const steps = guided.resolveGuidedSteps(switchRecipe, 240, 93);

  // Start of brew
  const start = guided.getGuidedProgress(steps, 0);
  assert.equal(start.stepIndex, 0);
  assert.equal(start.liveWaterG, 0);
  assert.equal(start.currentStep.valve, 'open');
  assert.equal(start.isFinished, false);

  // Midpoint of step 2 (15s..45s, 60g..120g -> at 30s should be 90g)
  const mid = guided.getGuidedProgress(steps, 30);
  assert.equal(mid.stepIndex, 1);
  assert.equal(mid.liveWaterG, 90);
  assert.equal(mid.stepRemainingSec, 15);
  assert.equal(mid.nextStep.valve, 'closed');

  // After suggested total duration (165s), tracks overtime cleanly
  const done = guided.getGuidedProgress(steps, 180);
  assert.equal(done.isFinished, true);
  assert.equal(done.overtimeSec, 15);
  assert.equal(done.liveWaterG, 240);
  assert.equal(done.overallProgress, 1);
});
