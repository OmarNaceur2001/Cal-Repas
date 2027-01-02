# CalRepas — Functional audit

Audit target: `phase-1-screen-integration` at `0b766e628d6aa9b00154f08e702412bd78e9a748`.
Audit date: 2026-12-17.

## Scope and evidence

This is a **static source audit** of the Vite/React/TypeScript application and its screen map. The GitHub connector can read and change repository files, but it cannot launch the user's local Windows app, inspect that browser's console/network panel, or access the user's Supabase project. Therefore runtime, network, and device-camera results are marked **not tested**, never assumed to pass.

The existing design is retained. Findings below are about behavior, persistence, and missing integrations.

## Status legend

- **Working (local only):** the UI handler and local calculation/state transition exist; no server persistence is implied.
- **Broken:** a visible action reports success or navigates without performing the promised operation, or its current flow cannot produce the advertised result.
- **Missing:** the required device/server integration is absent.
- **Not tested:** requires running the application or a configured provider.

## Screen-by-screen audit

| Screen | Actions / fields | Status | Root cause / evidence |
|---|---|---|---|
| 01 Splash | Restore session; route to home or welcome | Broken | Reads a local `isAuthenticated` boolean from localStorage; no Supabase session restoration or profile fetch. |
| 02 Welcome carousel | Skip, slide dots, continue, login link | Working (local only) | Navigation and slide index are React state. |
| 03 Profile setup | Name, sex, age, height, current/target weight, activity, continue | Partial | Inputs and validation update an onboarding draft in local state. No account write occurs here; auth currently fabricates a local profile. |
| 04 Goal selection | Select goal, calculate plan | Working (local only) | Selection and plan navigation are local; calculation is local. |
| 05 Daily plan | Display calorie/macros; continue | Partial | Formula is local and testable, but correctness depends on the onboarding draft; no server profile record exists. |
| 06 Auth | Email sign-up/login, Google, password visibility, forgot password, mode toggle | Broken | Email path calls `completeAuth` without checking credentials or contacting Supabase. Google handler uses a fabricated email and does not start OAuth. |
| Forgot password | Email and send reset link | Broken | Submit only sets `sent=true`; no password-reset request is sent. |
| 07 Scanner | Shutter, gallery, flash, barcode mode, describe mode, close, consent | Partial / Missing | Gallery reads a file into a data URL. Shutter clears the photo and navigates without opening a camera. Flash only changes UI state. No camera plugin or AI quota check exists. |
| 08 Analysis | Cancel, retry, describe fallback | Broken | A 1.5-second timer always switches to a network-error state. No Edge Function call is made. |
| 09 Meal result | Edit title, meal type, portion, grams, add/remove ingredient, favorite, correction, save | Partial | Local draft editing and nutrition arithmetic exist. Photo analysis never supplies real ingredients; save writes only local state. There is no server upload or database insert. |
| 10 Correct analysis | Text correction, quick chips, rerun | Broken | UI collects a correction but no Gemini/Edge Function call exists. |
| 11 No food found | Close, retake, describe | Working (local navigation) | Buttons only navigate; meaningful no-food result currently cannot originate from the analysis screen. |
| 12 Barcode | Close, flash, portion, add to journal | Broken / Missing | No barcode scanning engine or Open Food Facts request is wired. Flash is a UI toggle. |
| 13 Describe meal | Text entry, dictate, estimate | Broken / Partial | Dictation uses browser Web Speech only, hardcodes `fr-FR`, and handles only the first result item. Estimate creates an empty-ingredient draft and skips AI. |
| 14 Home | Day selector, progress link, hydration shortcut, meal cards, bottom nav | Partial | Display uses local state. Navigation works, but there is no cross-device or account persistence. |
| 15 Meal detail | Edit, portion, favorite, delete, back | Partial | Mutations operate on local React state/localStorage only. |
| 16 Hydration | Quick add, custom amount, undo, save | Partial | Local daily water log only; not synchronized or stored per authenticated user. |
| 17 Progress | Week/month, charts, weight link | Partial | Derived from local logs only; no server-backed history. |
| 18 Weight | Add/update weight, date, chart | Partial | Adds local entries only; no server write. |
| 19 Foods library | Search, tabs, favorite, select food, add to journal | Partial | Operates on local food/meal arrays; no remote catalog or per-user database. |
| 20 Food/recipe editor | Create/edit/delete food and recipe ingredients | Partial | Local array mutations only. |
| 21 Profile | Display user data, navigation, logout | Broken / Partial | Displays local profile; logout flips a local flag and does not revoke a server session. |
| 22 Goals | Edit calories/macros/target weight | Partial | Updates the local profile object; does not recalculate all targets from base facts or persist remotely. |
| 23 Settings | Theme, language, privacy, about, subscription, delete | Partial / Broken | Theme is local. Language is static. Privacy copy confirms backend is not enabled. Subscription is an informational placeholder. Delete only clears localStorage. |
| 24 Dark home | Theme variant | Same as 14 | Not a separate functional screen. |
| 25 Dark scanner | Theme variant | Same as 07 | Not a separate functional screen. |
| 26 Dark meal result | Theme variant | Same as 09 | Not a separate functional screen. |

## Cross-cutting findings

1. **No Supabase client is present** in the app dependencies or source. No `supabase/` directory, migration, or Edge Function exists on the audited branch.
2. **Authentication is simulated.** `AuthScreen.tsx` calls `completeAuth` directly. The Google button fabricates `google-user@calrepas.app`.
3. **Profile defaults can mask missing data.** `AppStateContext.tsx` creates a hard-coded female/28/168 cm/65 kg profile if onboarding numbers are absent. This is the likely source of the default profile seen during the user's test; existing profiles are not fetched from a server.
4. **All app data is browser-local.** `AppStateContext.tsx` persists the whole app state in `localStorage`; this is not a database or account-scoped sync.
5. **Photo AI and correction are not implemented.** `AnalysingScreen.tsx` always displays the network-error fallback after 1.5 seconds.
6. **Camera capture is absent.** `ScannerScreen.tsx` explicitly labels the native camera as a later phase; the shutter navigates without taking a photo.
7. **Voice input is fragile.** `DescribeMealScreen.tsx` hardcodes French, takes `results[0][0]`, and does not manage duplicate/late results or permission/error feedback.
8. **Barcode and subscription integrations are absent.**
9. **Client environment naming is inconsistent.** The tracked root `.env.example` documents `VITE_SUPABASE_ANON_KEY`, while the current Supabase React quickstart uses `VITE_SUPABASE_PUBLISHABLE_KEY` (the SDK accepts a publishable key or legacy anon key).

## Priority order

1. Supabase client + database schema + RLS + private photo bucket.
2. Real Auth/session restoration + persisted onboarding profile.
3. Remote CRUD for profile, meals, meal items, foods, hydration, and weight.
4. Camera/gallery → authenticated Edge Function → Gemini → validated result → Storage/database.
5. Describe/dictation and barcode provider integrations.
6. Subscription webhook and real account deletion.
7. Runtime browser/device validation and two-user RLS isolation tests.

## Validation still required

- Run `npm ci`, `npm run build`, and the test suite on the user's Windows environment after dependency installation.
- Configure Supabase URL/publishable key and Edge Function secrets in the user's Supabase project.
- Inspect browser console and Network panel and run end-to-end sign-up/login/profile/photo/meal CRUD tests.
- Test camera and microphone on a real Android device.
- Verify isolation with two separate Supabase accounts.

No item marked **Broken**, **Missing**, or **Not tested** should be described as complete until those checks have evidence.
