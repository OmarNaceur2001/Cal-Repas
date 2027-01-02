# CalRepas Full Project QA Report

**Audit date:** 2026-12-26

**Branch:** `local-update`

**Starting commit:** `a7c5b91`

**Final status:** **NOT READY**

## Executive result

The repository builds and lints cleanly, all 36 unit tests pass, the complete npm dependency audit reports zero vulnerabilities, and both Supabase Edge Functions pass Deno type-checking. A production preview smoke check returned the SPA shell for the tested routes.

The app is not marked ready because the most important backend checks could not run against an isolated Supabase instance: Docker is not running, and production was intentionally left untouched. This leaves two-account RLS isolation, real authentication, database migrations/RPCs, Storage, account deletion, Gemini calls, quota concurrency, and app-level end-to-end behavior unverified. Android and iOS projects are also absent from the repository.

No production data, remote database, account, or provider secret was changed or used for tests. No database schema, quota, or subscription price was changed.

## Checks executed

| Check | Result | Evidence |
| --- | --- | --- |
| TypeScript and production web build | **PASS** | `npm run build`; TypeScript and Vite completed. Vite transformed 3,247 modules. |
| Lint | **PASS** | `npm run lint`; Oxlint completed without findings. |
| Unit tests | **PASS** | `npx vitest run`; 3 files and 36 tests passed. |
| Dependency audit | **PASS** | `npm audit --audit-level=low`; zero vulnerabilities across production and development dependencies. |
| Edge Function type-check | **PASS** | `npx deno check --no-lock supabase/functions/analyze-meal/index.ts supabase/functions/delete-account/index.ts`. |
| Preview server route smoke check | **PASS, limited** | Local Vite preview returned HTTP 200 and `index.html` for `/`, `/connexion`, `/parametres`, `/scanner/code-barres`, `/decrire`, and `/accueil`. This does not exercise React interactions. |
| Diff whitespace check | **PASS** | `git diff --check`. |
| RLS / storage ownership | **STATIC REVIEW ONLY** | Policies and function grants were read; no database was available for an authenticated two-user test. |
| Database migration/RPC execution | **NOT RUN** | Supabase CLI is available, but Docker cannot connect to its Linux engine, so no isolated local database could start. |
| UI integration / end-to-end | **NOT RUN** | There is no DOM or E2E test harness in `app/package.json`; route smoke checks only verify server fallback. |
| Android / iOS build and device tests | **NOT RUN** | `app/android` and `app/ios` are absent; no device test was available. |

An initial `npm audit` run from the repository root returned `ENOLOCK` because the npm lockfile is under `app/`. The complete audit was then run from `app/` and passed with zero vulnerabilities; the root-level message is not an app dependency failure.

## Feature coverage

| Feature | QA coverage | Result / limitation |
| --- | --- | --- |
| Registration, login, logout, session restore, account switch | Source review plus account-switch unit tests | Supabase calls and state paths reviewed. No live sign-up, email confirmation, OAuth, session, or two-account test. A stale-state privacy race was fixed (QA-001). |
| Forgot password | Source review | Reset email and password update calls are implemented; email delivery and recovery-link behavior were not exercised. |
| French, Arabic RTL, English LTR, automatic/manual language | Unit tests and source review | Locale detection, preference, direction, formatting, and catalog-key parity are covered by unit tests. No visual/browser screen review. |
| Profile creation/editing and BMI/BMR/TDEE/macros | Unit tests and source review | Formula tests cover BMR, calorie floors, activity/goal behavior, BMI, and ingredient calculations. Remote profile writes were not exercised. |
| Meal, ingredient, food, and recipe CRUD | Source and SQL review | Client operations and atomic update/save RPCs are present. No live CRUD, failure rollback, or persistence-after-restart run. |
| AI image/description/correction, consent, and quotas | Source review and Deno type-check | Request validation, schema validation, user verification, quota reservation, and server-only Gemini key use are present in code. No Gemini request or concurrency/quota test was run. |
| Barcode scan and Open Food Facts | Source review | Web/native code paths and manual barcode entry are present. No camera permission or live catalog request was run. |
| Weight, progress, hydration | Source review and nutrition/date tests | Supabase persistence paths were reviewed; no live save/reload/chart interaction test. |
| Settings, account deletion, subscriptions | Source review and Edge Function type-check | Deletion flow is implemented but not run. Subscription screen is explicitly informational; billing integration is incomplete. |
| Data persistence and account separation | Source review | Account data is fetched from Supabase and is not written to the app’s general local state key. Runtime persistence and RLS isolation remain unverified. |
| Responsive layout, accessibility, performance, browser compatibility | Build output and source review only | No visual matrix, screen-reader/axe run, browser console inspection, memory profile, or Chrome/Firefox/Safari/Edge comparison. |

## Findings and fixes

### QA-001 — HIGH — Previous account data could remain visible during account switching — FIXED

**Affected functionality:** account/session switching and pending meal content.

**Cause:** when Supabase emitted a new user without an intervening sign-out, `AppStateContext` began loading the new profile and collections before clearing the old account’s in-memory records. If the new account load failed, the catch path retained those records. Pending scan photos and meal drafts were also not cleared in that path.

**Fix:** clear account-scoped state, pending scan photo, and meal draft immediately when the active or persisted user id differs from the incoming id. Keep the new account in a loading state until its data resolves. Added four tests for active-id, persisted-id, matching-id, and first-login cases in `app/src/context/accountState.test.ts`.

**Verification:** all 36 unit tests, lint, and production build pass. Provider-level two-account integration is still required to verify the full event timing against Supabase.

### QA-002 — HIGH — Backend security and data flows lack isolated runtime verification — OPEN RELEASE BLOCKER

**Affected functionality:** Supabase Auth, two-user RLS, database migrations and RPCs, Storage ownership, account deletion, AI quota enforcement, and Gemini integration.

**Cause:** Docker Desktop’s engine pipe is unavailable in this environment. Running these against the configured remote project would risk production data and violate the isolated-test requirement, so no remote tests were attempted.

**Static review:** all app tables have RLS enabled; owner policies use `auth.uid()`, child rows include user ownership and composite parent references, the photo bucket is private with user-folder policies, and the quota reservation function is executable only by `service_role`. Edge Functions validate the bearer token with `auth.getUser()`. These are source findings, not proof of live database behavior.

**Required verification:** start an isolated Supabase stack, apply migrations there, and test two independent users against every protected table, RPC, Storage path, account deletion, and concurrent quota reservations. Do not run these tests against production.

### QA-003 — MEDIUM — Capacitor native targets are not present — OPEN

**Affected functionality:** Android/iOS builds, native camera and barcode permissions, and device compatibility.

**Cause:** the repository has Capacitor configuration and plugins but no `app/android` or `app/ios` project. No native build or physical-device check can be performed until those projects are generated and configured as described in `BACKEND_SETUP.md`.

### QA-004 — MEDIUM — Subscription purchase flow is not implemented — OPEN

**Affected functionality:** subscription management and premium entitlement.

**Cause:** the paywall explicitly says purchases are unavailable; RevenueCat/store purchase flows and subscription webhooks are not implemented. The informational screen was not represented as a working purchase flow.

### QA-005 — LOW — Generated Supabase CLI state was tracked — FIXED

**Affected functionality:** repository hygiene and project metadata exposure.

**Cause:** nine files under `supabase/.temp/` were tracked. The pooler URL contained a project endpoint but **no URL password**; the tracked-file scan found no service key, private key, or recognized API-token pattern.

**Fix:** added `supabase/.temp/` to the root `.gitignore` and removed the generated files from Git’s index while keeping the local files in place. Added a CI check to prevent tracked Supabase CLI state from returning. The local ignore check passes.

### QA-006 — LOW — Browser/device and accessibility verification remains open — OPEN

**Affected functionality:** screen interactions, viewport layouts, keyboard/screen-reader behavior, camera/microphone permissions, runtime errors, and performance.

**Cause:** the repository has no UI automation harness, and only the built SPA shell was smoke-checked over localhost. The preview was not visually inspected; there was no physical Android/iOS device or multi-browser matrix available.

## Security review

- No recognized secret-key or private-key pattern was found in the current tracked source. The tracked `.env` files are examples; `app/.env.local` was not read or printed.
- The browser uses the Supabase publishable key; the service-role key and Gemini key are read by server-side Edge Functions from environment secrets.
- Authentication is checked in both Edge Functions. The analyze function validates bounded request bodies and schemas before calling Gemini, and does not log meal text, generated food data, or provider error bodies.
- RLS, Storage path ownership, and quota RPC permissions were checked statically. No live authorization test was possible.
- No production Supabase or Gemini service was contacted for QA, and no test account or user data was created.

## Compatibility and performance observations

- The production build succeeds. The generated lazy barcode route chunk is about 128 KB gzip and the chart chunk about 109 KB gzip. No runtime timing or memory benchmark was performed.
- The local preview’s SPA fallback served all six sampled routes with HTTP 200. This does not prove that the route’s component or interactions load correctly.
- French/English LTR and Arabic RTL have unit coverage for language selection and document direction, but visual overflow and alignment at mobile/tablet/desktop sizes remain untested.
- Camera, microphone, barcode, Android, iOS, and browser-specific behavior require manual device/browser runs.

## CI changes made

The GitHub Actions workflow now runs on `local-update`, runs lint and a full npm audit in addition to build/unit tests, checks that Supabase CLI state is not tracked, and retains the Deno Edge Function type-check. The workflow itself was not run by GitHub during this audit; the equivalent local commands passed except database-backed checks, which require Docker.

## Required follow-up before READY

1. Start Docker and a local Supabase stack, apply the migrations locally, and run database/RPC/RLS/Storage tests with two isolated users.
2. Run auth, recovery, meal/food CRUD, persistence, account switching, deletion, and AI quota tests against that local stack.
3. Configure Gemini only in local Edge Function secrets and test valid/invalid requests, provider failure, and concurrent quota requests.
4. Generate/configure Android and iOS projects, then test camera, gallery, barcode, dictation, and permission-denied paths on supported devices.
5. Run a browser interaction and accessibility matrix on Chrome, Firefox, Safari, and Edge, plus responsive screenshots and runtime console checks.
6. Complete the subscription integration before presenting the paywall as purchasable.
