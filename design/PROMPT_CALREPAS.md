# CalRepas: turn my Stitch designs into a fully working mobile app

## 1. Context
This folder contains my Stitch export: 26 folders (01 to 26), each with a screen mockup (code.html), and calrepas_design_system.md. The screens are NOT functional. There is no existing app, backend or camera code: build everything.
The product is an AI calorie tracker in the same category as Cal AI (photo, barcode or text description gives calories and macros). Use my own designs and name; do not copy Cal AI's branding, texts or assets.

## 2. Rules (always apply)
- Read calrepas_design_system.md and every code.html before writing code.
- Never modify the Stitch folders. Create the app in a new folder `app/`.
- The HTML is a visual reference: rebuild it as clean React components. No Tailwind CDN, no hotlinked placeholder images.
- Names, meals, numbers in mockups are sample data. Never hardcode them.
- No dead buttons, no fake data, no "Coming soon". If a feature is out of scope, remove its button and tell me.
- UI in French, "tu" tone. Units kcal, g, kg, cm.
- Work one phase at a time. After each phase: run the app, click through it, fix errors, commit to git, report what works and what does not, then WAIT for my "OK".
- Never say something works if you have not run it.
- Never invent keys. Ask me, and keep a `.env.example`.
- Check the official docs for current library and model versions.

## 3. Stack
- Vite, React, TypeScript, Tailwind, React Router, TanStack Query, zod, recharts, lucide-react.
- Capacitor (Android first, iOS later). Bundle the built files inside the app.
- Supabase: Auth, Postgres, private Storage, Edge Functions.
- AI: Gemini vision model called ONLY from an Edge Function. Model name in a server environment variable.
- Camera and gallery: @capacitor/camera (with web fallback). Barcode: a Capacitor ML Kit scanner (@zxing/browser on web) + Open Food Facts API.
- Subscriptions: RevenueCat with Google Play Billing.

## 4. Navigation and buttons
Bottom bar: Accueil, Progrès, central round Scanner button, Aliments, Profil. Every back arrow and close icon works, as does the Android back button.

Onboarding and auth
- 01 Splash: logged in goes to 14, otherwise 02.
- 02 Carousel: "Continuer" next slide then 03; "Passer" goes to 03; "Se connecter" goes to 06.
- 03 Profile (sex, age, height, weight, target weight, activity) then 04 Goal then 05 Daily plan then 06. Validate every field.
- 06 Email/password sign up and login, password reset, native Google sign-in. Remove the Apple button for Android (Sign in with Apple will be added before iOS). Save onboarding data to the account, then go to 14.

Meal logging
- 07 Scanner: shutter takes a compressed photo then 08. Modes: dish, barcode (12), gallery, describe (13). Flash and close work. Handle refused camera permission.
- 08 Analysing: cancel button; timeout and network error with retry.
- 09 Result: edit grams per ingredient and portions with instant recalculation; add/remove ingredient; "Corriger" opens 10; favorite; "Terminé" saves meal + photo then 14. Prevent double saves.
- 10 Correction sheet: free text and quick chips; "Relancer l'analyse" calls the AI again with the correction.
- 11 No food found: "Reprendre une photo" goes to 07; "Décrire mon repas" goes to 13.
- 12 Barcode: show product, brand, Nutri-Score, portions; "Ajouter au journal". Unknown product links to 13.
- 13 Describe: text, "Dicter" only if supported, "Estimer" returns the same result screen as 09.

Daily tracking
- 14 Home: week selector, streak, calorie ring, macro bars, meals of the selected day (tap opens 15), hydration shortcut to 16. Hide the steps activity card.
- 15 Meal detail: edit, add to favorites, delete with in-app confirmation.
- 16 Water: +250, +500, +750 ml, custom amount, undo, save. Default goal 2000 ml.

Progress
- 17 Week/Month toggle, streak, daily average, calories vs target chart, macro split, link to 18.
- 18 Weight chart (30 days), progress to target, "Ajouter mon poids".

Foods and profile
- 19 Tabs Favoris, Récents, Mes aliments; search; tap a food, choose portion, add to journal; create button opens 20.
- 20 Create/edit/delete a food or recipe; recipe totals are computed from ingredients.
- 21 Profile: real data, links to 18, 16, 22, 23, subscription, logout.
- 22 Edit goals: sliders and numeric fields, same safety limits.
- 23 Settings: units, language (French), theme Clair/Sombre/Auto, privacy policy, About (estimates, not medical advice), manage subscription, delete account with confirmation. Remove meal reminders for now.
- 24, 25, 26 are the dark theme of 14, 07, 09: not separate screens.

For any button in the mockups not listed here, propose its action and ask me.

## 5. Screens to create (missing from designs, same design system)
Paywall, forgot password, privacy policy, public account-deletion web page, consent before the first photo is sent to the AI.

## 6. Data and security
Tables: profiles, meals, meal_items, foods, recipe_items, favorites, water_logs, weight_logs, ai_usage, subscriptions.
Row Level Security on every table and on the meal-photos bucket: each user only reads and writes their own data. ai_usage and subscriptions are written only by the server. Secrets never reach the client.
Account deletion removes all rows, photos and the auth user, and tells the user to cancel any store subscription separately.

## 7. AI function
Input: image OR text, plus optional correction. Output, validated with zod:
{ is_food, meal_name, meal_type, items: [{ name, grams, count, per_100g: { kcal, protein, carbs, fat } }] }
The app computes totals itself. Handle non-food, bad JSON, timeouts. Show that values are estimates. Include Tunisian and Maghreb dishes in the test cases. Detect count as the number of repeated units visible for each ingredient (for example 3 pasta portions, 4 desserts, 5 muffins); return count: 1 when no reliable repeated-unit count is visible. The app must calculate totals from each item's count and must never apply a meal-wide portions multiplier.

## 8. Nutrition rules
Mifflin-St Jeor x 1.2 / 1.375 / 1.55 / 1.725. Loss about -500 kcal, gain about +300. Macros about 40/30/30 (more protein when losing). Never below 1200 kcal (women) or 1500 (men). Never faster than 0.75 kg per week. Users must be 18+. Refuse a target weight with BMI under 18.5. Add unit tests.

## 9. Monetization
5 free AI analyses in total, then Premium. Barcode and manual logging stay free. Quota enforced in the Edge Function, plus a daily limit for Premium. RevenueCat webhook updates subscriptions. Paywall shows monthly and yearly prices loaded from the store (never hardcoded), "Restaurer mes achats", terms and privacy links.

## 10. Phases
0. Audit: write SCREEN_MAP.md listing every button, link and field of each screen with its action, plus open questions. No code.
1. Project setup, design system, themes, all screens rebuilt and linked (empty states).
2. Supabase, auth, onboarding, profile.
3. Camera, AI analysis, correction, saving a meal.
4. Home and meal detail.
5. Barcode and describe.
6. Water, weight, progress.
7. Foods, recipes, profile, settings, account deletion.
8. Paywall and subscriptions.
9. Android build (APK to test on my phone, then signed AAB), icon, splash, permissions.

Done means: every button does something real, data survives an app restart, two accounts cannot see each other's data, and loading, empty and error states exist everywhere.

Start with phase 0 only.
