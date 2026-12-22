import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const requireModule = createRequire(import.meta.url);
const testDirectory = path.dirname(fileURLToPath(import.meta.url));

function load(file, mocks = {}, extraGlobals = {}) {
  const source = ts.transpileModule(
    fs.readFileSync(path.join(testDirectory, "..", file), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
        jsx: ts.JsxEmit.ReactJSX,
      },
    },
  ).outputText;
  const exports = {};
  vm.runInNewContext(source, {
    exports,
    require: (id) => (id in mocks ? mocks[id] : requireModule(id)),
    Date,
    FormData,
    process,
    URL,
    ...extraGlobals,
  });
  return exports;
}

const domain = load("src/lib/domain.ts");
const validCoffeeId = "123e4567-e89b-42d3-a456-426614174001";

function makeForm(fields) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
}

test("localInputToIso converts valid wall-clock inputs and returns null on malformed dates without throwing", () => {
  assert.equal(domain.localInputToIso("2026-12-20T09:30"), "2026-12-20T09:30:00.000Z");
  assert.equal(domain.localInputToIso("2026-12-20"), "2026-12-20T00:00:00.000Z");
  for (const invalid of ["not-a-date", "2026-13-01T10:00", "2026-01-32T10:00", "2026-01-01T25:00", ""]) {
    assert.equal(domain.localInputToIso(invalid), null);
  }
});

test("createBrew verifies coffee_id ownership and rejects unknown methods, out-of-range metrics, and oversized text", async () => {
  let coffeeOwnerChecked = false;
  let inserted = null;
  let ownedCoffee = null;

  const db = {
    auth: { getUser: async () => ({ data: { user: { id: "owner" } } }) },
    from(table) {
      if (table === "coffees") {
        return {
          select() { return this; },
          eq(col, val) {
            if (col === "user_id" && val === "owner") coffeeOwnerChecked = true;
            return this;
          },
          maybeSingle: async () => ({ data: ownedCoffee, error: null }),
        };
      }
      return {
        insert: async (row) => {
          inserted = row;
          return { error: null };
        },
      };
    },
  };

  const actions = load("src/app/(app)/brews/actions.ts", {
    "@/lib/domain": domain,
    "@/lib/supabase/server": { createClient: async () => db },
    "next/cache": { revalidatePath() {} },
    "next/navigation": { redirect(url) { throw new Error(`redirect:${url}`); } },
  });

  // 1. Foreign / non-existent coffee_id is rejected before inserting
  const foreignRes = await actions.createBrew(
    {},
    makeForm({ method: "v60", coffee_id: validCoffeeId }),
  );
  assert.ok(foreignRes.error);
  assert.equal(coffeeOwnerChecked, true);
  assert.equal(inserted, null);

  // 2. Invalid method, malformed date, negative dose, and oversized comments are rejected
  for (const badFields of [
    { method: "unknown_method" },
    { method: "v60", brewed_at: "invalid-date" },
    { method: "v60", dose_g: "-5" },
    { method: "v60", water_temp_c: "150" },
    { method: "v60", comments: "x".repeat(2001) },
  ]) {
    const res = await actions.createBrew({}, makeForm(badFields));
    assert.ok(res.error);
    assert.equal(inserted, null);
  }

  // 3. Owned coffee succeeds
  ownedCoffee = { id: validCoffeeId };
  await assert.rejects(
    actions.createBrew({}, makeForm({ method: "v60", coffee_id: validCoffeeId, dose_g: "18", water_g: "288" })),
    /redirect:\/brews\?saved=created/,
  );
  assert.equal(inserted.coffee_id, validCoffeeId);
  assert.equal(inserted.user_id, "owner");
});

test("deleteBrew and deleteCoffee require authentication, scope deletes to user_id, and reject unsafe IDs", async () => {
  let currentUser = null;
  const deleteFilters = [];
  const db = {
    auth: { getUser: async () => ({ data: { user: currentUser } }) },
    from() {
      return {
        delete() { return this; },
        update() { return this; },
        eq(col, val) {
          deleteFilters.push([col, val]);
          return this;
        },
      };
    },
  };

  const mocks = {
    "@/lib/domain": domain,
    "@/lib/supabase/server": { createClient: async () => db },
    "next/cache": { revalidatePath() {} },
    "next/navigation": { redirect(url) { throw new Error(`redirect:${url}`); } },
  };
  const brewActions = load("src/app/(app)/brews/actions.ts", mocks);
  const coffeeActions = load("src/app/(app)/coffees/actions.ts", mocks);

  // Path traversal / unsafe IDs are ignored before touching DB
  await brewActions.deleteBrew(makeForm({ id: "../admin" }));
  await coffeeActions.deleteCoffee(makeForm({ id: "//evil.com" }));
  await coffeeActions.setCoffeeFinished(makeForm({ id: "../evil", finished: "true" }));
  assert.equal(deleteFilters.length, 0);

  // Unauthenticated calls redirect to /login without deleting
  await assert.rejects(brewActions.deleteBrew(makeForm({ id: validCoffeeId })), /redirect:\/login/);
  await assert.rejects(coffeeActions.deleteCoffee(makeForm({ id: validCoffeeId })), /redirect:\/login/);
  assert.equal(deleteFilters.length, 0);

  // Authenticated calls always filter by both id and user_id
  currentUser = { id: "owner-123" };
  await assert.rejects(brewActions.deleteBrew(makeForm({ id: validCoffeeId })), /redirect:\/brews/);
  assert.deepEqual(deleteFilters, [["id", validCoffeeId], ["user_id", "owner-123"]]);
});

test("signUp enforces invite code when SIGNUP_INVITE_CODE is configured, 8-char passwords, and hides raw errors", async () => {
  let signUpError = null;
  const db = {
    auth: {
      signUp: async () => ({ data: { session: null }, error: signUpError }),
    },
  };

  const authActions = load("src/app/auth/actions.ts", {
    "@/lib/supabase/server": { createClient: async () => db },
    "next/cache": { revalidatePath() {} },
    "next/headers": { headers: async () => new Map([["origin", "https://coffee.example.com"]]) },
    "next/navigation": { redirect(url) { throw new Error(`redirect:${url}`); } },
  });

  const prevInvite = process.env.SIGNUP_INVITE_CODE;
  try {
    process.env.SIGNUP_INVITE_CODE = "amigos-cafe-2026";

    // Wrong or missing invite code rejected before hitting Supabase
    const badInvite = await authActions.signUp(
      {},
      makeForm({ email: "a@b.com", password: "password123", invite_code: "wrong" }),
    );
    assert.equal(badInvite.error, "Código de invitación inválido.");

    // Short password rejected (< 8 chars)
    const shortPass = await authActions.signUp(
      {},
      makeForm({ email: "a@b.com", password: "1234567", invite_code: "amigos-cafe-2026" }),
    );
    assert.match(shortPass.error, /8 caracteres/);

    // Raw Supabase error (e.g. enumeration string) is masked behind a generic Spanish message
    signUpError = { message: "User already registered", status: 400 };
    const masked = await authActions.signUp(
      {},
      makeForm({ email: "a@b.com", password: "password123", invite_code: "amigos-cafe-2026" }),
    );
    assert.equal(masked.error.includes("User already registered"), false);
  } finally {
    if (prevInvite === undefined) delete process.env.SIGNUP_INVITE_CODE;
    else process.env.SIGNUP_INVITE_CODE = prevInvite;
  }
});

test("requestPasswordReset prevents email enumeration, uses NEXT_PUBLIC_SITE_URL callback, and surfaces rate limits", async () => {
  let resetError = null;
  let capturedRedirectTo = null;
  const db = {
    auth: {
      resetPasswordForEmail: async (_email, opts) => {
        capturedRedirectTo = opts?.redirectTo ?? null;
        return { error: resetError };
      },
    },
  };

  const authActions = load("src/app/auth/actions.ts", {
    "@/lib/supabase/server": { createClient: async () => db },
    "next/cache": { revalidatePath() {} },
    "next/headers": { headers: async () => new Map([["origin", "https://evil.example.com"]]) },
    "next/navigation": { redirect(url) { throw new Error(`redirect:${url}`); } },
  });

  const prevSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  try {
    process.env.NEXT_PUBLIC_SITE_URL = "https://coffee.example.com";

    // Invalid email rejected before hitting Supabase
    const invalid = await authActions.requestPasswordReset({}, makeForm({ email: "not-an-email" }));
    assert.ok(invalid.error);
    assert.equal(capturedRedirectTo, null);

    // Non-existent user / raw Supabase error is masked behind neutral message (anti-enumeration)
    resetError = { message: "User not found", status: 400 };
    const masked = await authActions.requestPasswordReset(
      {},
      makeForm({ email: "nobody@example.com" }),
    );
    assert.equal(masked.error, undefined);
    assert.match(masked.message, /Si existe una cuenta/);
    assert.equal(
      capturedRedirectTo,
      "https://coffee.example.com/auth/callback?next=%2Freset-password",
    );

    // Rate limit surfaces generic cooldown message
    resetError = { message: "Email rate limit exceeded", status: 429 };
    const limited = await authActions.requestPasswordReset(
      {},
      makeForm({ email: "a@b.com" }),
    );
    assert.match(limited.error, /Demasiados intentos/);
  } finally {
    if (prevSiteUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = prevSiteUrl;
  }
});

test("updatePassword requires recovery session, validates password rules, and revokes global sessions on success", async () => {
  let currentUser = null;
  let updateError = null;
  let signOutScope = null;
  const db = {
    auth: {
      getUser: async () => ({ data: { user: currentUser } }),
      updateUser: async () => ({ error: updateError }),
      signOut: async (opts) => {
        signOutScope = opts?.scope ?? "default";
      },
    },
  };

  const authActions = load("src/app/auth/actions.ts", {
    "@/lib/supabase/server": { createClient: async () => db },
    "next/cache": { revalidatePath() {} },
    "next/headers": { headers: async () => new Map() },
    "next/navigation": { redirect(url) { throw new Error(`redirect:${url}`); } },
  });

  // Short password & mismatch rejected before touching Supabase
  const shortPass = await authActions.updatePassword(
    {},
    makeForm({ password: "123", confirm_password: "123" }),
  );
  assert.match(shortPass.error, /8 caracteres/);

  const mismatch = await authActions.updatePassword(
    {},
    makeForm({ password: "password123", confirm_password: "password456" }),
  );
  assert.match(mismatch.error, /no coinciden/);

  // Unauthenticated call redirects to /login?error=recovery
  await assert.rejects(
    authActions.updatePassword(
      {},
      makeForm({ password: "password123", confirm_password: "password123" }),
    ),
    /redirect:\/login\?error=recovery/,
  );

  // Authenticated call masks raw errors
  currentUser = { id: "user-1" };
  updateError = { message: "internal db error", status: 500 };
  const maskedErr = await authActions.updatePassword(
    {},
    makeForm({ password: "password123", confirm_password: "password123" }),
  );
  assert.equal(maskedErr.error.includes("internal db error"), false);

  // Authenticated success revokes all sessions and redirects to /login?reset=success
  updateError = null;
  await assert.rejects(
    authActions.updatePassword(
      {},
      makeForm({ password: "new-strong-password", confirm_password: "new-strong-password" }),
    ),
    /redirect:\/login\?reset=success/,
  );
  assert.equal(signOutScope, "global");
});

test("service worker bumps cache version to v3 and never caches navigate HTML responses", () => {
  const swSource = fs.readFileSync(path.join(testDirectory, "..", "public/sw.js"), "utf8");
  assert.match(swSource, /const CACHE = "coffee-log-v3"/);
  const navBlock = swSource.split('if (request.mode === "navigate")')[1]?.split("return;")[0] ?? "";
  assert.ok(navBlock.length > 0);
  assert.equal(navBlock.includes(".put("), false);
});
