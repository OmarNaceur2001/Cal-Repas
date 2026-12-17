# CalRepas — Screen Map & Phase 0 Audit

This document maps every screen from the 26 Stitch mockups (`01`–`26`), the 5 missing screens required by `PROMPT_CALREPAS.md` (Section 5), shared navigation, and open questions requiring confirmation before starting Phase 1.

> **Theme variants (not separate screens):**
> - `24._accueil_mode_sombre` → Dark theme of `14` (Accueil)
> - `25._scanner_mode_sombre` → Dark theme of `07` (Scanner)
> - `26._r_sultat_du_repas_mode_sombre` → Dark theme of `09` (Résultat du repas)

---

## Shared Bottom Navigation (Screens `14`, `17`, `19`, `21`)

| Element | Type | Action |
|---|---|---|
| `Accueil` | Tab link | Navigate to `14` (Accueil) |
| `Progrès` | Tab link | Navigate to `17` (Progrès) |
| `Scanner un repas` (central round `photo_camera` button) | Action button | Navigate to `07` (Scanner) |
| `Aliments` | Tab link | Navigate to `19` (Aliments) |
| `Profil` | Tab link | Navigate to `21` (Profil) |

> **Hardware / system back button (Android):** Every screen supports Android back navigation (`arrow_back` / `close` / modal dismiss, or exit confirmation on root tabs).

---

## 1. Onboarding & Auth (`01`–`06`)

### 01. Splash (`01._splash_calrepas`)
No interactive buttons, links, or fields.
- **Auto-action on mount:** Restore auth session and check profile onboarding completion.
  - Logged in with complete profile → `14` (Accueil)
  - Logged out → `02` (Bienvenue carrousel)

### 02. Bienvenue Carrousel (`02._bienvenue_carrousel`)
| Element | Type | Action |
|---|---|---|
| `Passer` | Button | Skip carousel and navigate to `03` (Configuration du profil) |
| Slide dots (`Diapositive 1`, `2`, `3`) | Tab buttons | Jump to slide 0, 1, or 2 (also supports horizontal swipe) |
| `Continuer` / `Commencer` (slide 3) | Primary button | Advance to next slide (slides 1–2); on slide 3, navigate to `03` *(Note: mockup loops back to slide 1; app will navigate to `03`)* |
| `Se connecter` | Link button | Navigate to `06` (Connexion / Inscription) in login mode |

### 03. Configuration du profil (`03._configuration_du_profil`)
| Element | Type | Validation / Action |
|---|---|---|
| `Retour` (`arrow_back`) | Icon button | Navigate back to `02` |
| `Femme` / `Homme` (`Sexe`) | Segmented toggle buttons | Required; sets biological sex for Mifflin-St Jeor & calorie floor (`1200` women / `1500` men) |
| `Âge` (`ans`) | Numeric input | Required; integer `>= 18` and `<= 120` |
| `Taille` (`cm`) | Numeric input | Required; `100`–`250` cm |
| `Poids actuel` (`kg`, step `0.1`) | Numeric input | Required; `30`–`300` kg |
| `Poids cible` (`kg`, step `0.1`) | Numeric input | Required; `30`–`300` kg, and resulting BMI (`target_kg / (height_m)^2`) must be `>= 18.5` |
| `Niveau d'activité` (`Sédentaire`, `Modérément actif`, `Très actif`) | Single-select cards | Required *(see Open Question #1 regarding 3 cards vs 4 Mifflin-St Jeor multipliers)* |
| `Continuer` | Primary button | Validate all fields, store onboarding draft, navigate to `04` |

### 04. Choix de l'objectif (`04._choix_de_l_objectif`)
| Element | Type | Action |
|---|---|---|
| `Retour` (`arrow_back`) | Icon button | Navigate back to `03` |
| `Perdre du poids` | Radio card | Select weight loss goal (~`-500 kcal`, capped at `0.75 kg/week`) |
| `Maintenir` | Radio card | Select weight maintenance goal (`TDEE`) |
| `Prendre de la masse` | Radio card | Select lean gain goal (~`+300 kcal`, higher protein split) |
| `Calculer mon plan` | Primary button | Compute daily calorie & macro targets, navigate to `05` |

### 05. Objectif quotidien (`05._objectif_quotidien`)
| Element | Type | Action |
|---|---|---|
| *(Proposed addition)* `Retour` (`arrow_back`) | Icon button | Navigate back to `04` *(see Open Question #3)* |
| `C'est parti` | Primary button | Navigate to `06` (Connexion / Inscription) in sign-up mode |

*(Dynamic display only: target weight & estimated duration, calorie ring, and Glucides / Protéines / Lipides g & % cards.)*

### 06. Connexion / Inscription (`06._connexion_inscription`)
| Element | Type | Action |
|---|---|---|
| `Retour` (`arrow_back`) | Icon button | Navigate back (`05` or `02`) |
| `Continuer avec Apple` | Button (in mockup) | **Removed for Android** per specification (to be added before iOS) |
| `Continuer avec Google` | Button | Native Google Sign-In; saves pending onboarding profile to Supabase if new user, navigates to `14` |
| `Adresse e-mail` | Email input | Required, valid email format (no pre-filled sample data) |
| `Mot de passe` | Password input | Required (min length validated, no pre-filled `••••••••••`) |
| `Afficher le mot de passe` (`visibility`) | Icon button | Toggle password masking (`password` / `text`) |
| *(Required addition)* `Mot de passe oublié ?` | Link button (login mode) | Navigate to **Forgot Password** screen (Section 5) |
| `Créer mon compte` / `Se connecter` | Primary button | Sign up or log in via Supabase Auth; save onboarding data to `profiles`; navigate to `14` |
| `Se connecter` / `Créer un compte` (footer) | Link button | Toggle between sign-up and login modes |

---

## 2. Meal Logging (`07`–`13`, plus `25` & `26` dark themes)

### 07. Scanner (`07._scanner` & `25._scanner_mode_sombre`)
| Element | Type | Action |
|---|---|---|
| `Fermer le scanner` (`close`) | Icon button | Close scanner and return to previous screen (`14`) |
| `Activer le flash` (`flash_off` / `flash_on`) | Icon button | Toggle camera flash/torch (hidden or disabled if unsupported on web/device) |
| `Scanner un plat` | Mode tab button | Keep/switch to dish photo mode (displays shutter) |
| `Code-barres` | Mode tab button | Navigate to `12` (Scan code-barres) |
| `Galerie` | Mode tab button | Open device photo gallery; compress selected image; check AI consent & quota; navigate to `08` |
| `Décrire` | Mode tab button | Navigate to `13` (Décrire un repas) |
| `Prendre une photo` (shutter) | Primary circle button | Capture & compress photo via `@capacitor/camera` (or web fallback); check AI consent (show consent modal before 1st photo) & quota (show Paywall if exhausted); navigate to `08` |
| *(Permission refused state)* `Autoriser la caméra` / `Ouvrir les réglages` | Action buttons | Shown when camera permission is denied, alongside shortcuts to `Galerie` and `Décrire` |

### 08. Analyse en cours (`08._analyse_en_cours`)
| Element | Type | Action |
|---|---|---|
| `Annuler l'analyse` (`close`) | Icon button | Abort Edge Function call and return to `07` (or `13` / `09` if came from Describe / Correction) |
| *(Error / timeout state)* `Réessayer` | Primary button | Retry the AI Edge Function request |
| *(Error / timeout state)* `Décrire mon repas` | Secondary button | Fallback to `13` (Décrire un repas) |

*(On success: if `is_food === false` → `11`; if `is_food === true` → `09`.)*

### 09. Résultat du repas (`09._r_sultat_du_repas` & `26._r_sultat_du_repas_mode_sombre`)
| Element | Type | Action |
|---|---|---|
| `Retour` (`arrow_back`) | Icon button | Return to previous screen (confirm discard if unsaved) |
| `Plus d'options` (`more_horiz`) | Icon button | *(Not in prompt — see Open Question #2)* Propose opening action menu: **Ajouter / retirer des favoris**, **Changer le type de repas** (Petit-déjeuner / Déjeuner / Dîner / Collation), **Annuler** |
| Meal type badge (e.g. `Déjeuner`) | Chip / button | Tap to select meal type (`Petit-déjeuner`, `Déjeuner`, `Dîner`, `Collation`) |
| `Diminuer la portion` (`-`) / `Augmenter la portion` (`+`) | Stepper buttons | Adjust portion multiplier (`0.5`–`10`), instantly recalculating kcal, macros, and ingredient amounts |
| Ingredient grams (`input[type="number"]`) | Numeric input (per row) | Edit grams for an ingredient with instant recalculation of item & total kcal/macros |
| *(Required addition)* `Supprimer l'ingrédient` | Icon button (per row) | Remove an ingredient row from the meal and recalculate totals |
| *(Required addition)* `+ Ajouter un ingrédient` | Secondary / text button | Add an ingredient (search/custom or quick entry) and recalculate totals |
| *(Required addition)* `Favori` (`favorite_border` / `favorite`) | Icon button (header or inside `more_horiz`) | Toggle favorite status when saving / saved |
| `Corriger` | Secondary button | Open `10` (Corriger l'analyse) |
| `Terminé` | Primary button | Prevent double-taps; upload photo (if any) to private Storage `meal-photos`, save meal + `meal_items` (+ favorite if toggled) to Supabase, navigate to `14` |

*(Includes visible disclaimer that nutritional values are AI estimates.)*

### 10. Corriger l'analyse (`10._corriger_l_analyse`)
| Element | Type | Action |
|---|---|---|
| `Fermer` (`close`) | Icon button | Dismiss sheet without changes, return to `09` |
| `Explique l'erreur` | Textarea | Free-text description of what to correct (no pre-filled sample text) |
| Quick chips (`+ Sauce ajoutée`, `Portion plus grande`, `Changer un ingrédient`) | Chip buttons | Append or insert prompt snippet into textarea |
| `Relancer l'analyse` | Primary button | Validate non-empty text; call AI Edge Function with original photo/text + correction (via `08`); update `09` with new results |

### 11. Erreur de scan (`11._erreur_de_scan`)
| Element | Type | Action |
|---|---|---|
| `Fermer` (`close`) | Icon button | Return to `14` (Accueil) |
| `Reprendre une photo` | Primary button | Navigate to `07` (Scanner) |
| `Décrire mon repas` | Secondary button | Navigate to `13` (Décrire un repas) |

### 12. Scan code-barres (`12._scan_code_barres`)
| Element | Type | Action |
|---|---|---|
| `Fermer` (`close`) | Icon button | Close barcode scanner and return to `07` or `14` |
| `Flash` (`flash_off` / `flash_on`) | Icon button | Toggle camera flash/torch |
| Portion selector buttons (e.g., `1 portion`, `2 portions`, `100 g`, custom g) | Pill buttons / input | Scale Open Food Facts nutritional values (`kcal`, `Glucides`, `Protéines`, `Lipides`) |
| `Ajouter au journal` | Primary button | Save scanned product as a meal in Supabase (prevent double saves), navigate to `14` |
| *(Unknown product / not found state)* `Décrire mon repas` | Primary/Secondary button | Navigate to `13` (Décrire un repas) |
| *(Unknown product state)* `Scanner à nouveau` | Secondary button | Reset scanner to scan another barcode |

### 13. Décrire un repas (`13._d_crire_un_repas`)
| Element | Type | Action |
|---|---|---|
| `Retour` (`arrow_back`) | Icon button | Navigate back (`07` or `14`) |
| `Qu'as-tu mangé ?` | Textarea | Free-text meal description (no pre-filled sample text) |
| `Dicter` (`mic`) | Pill button | Voice-to-text dictation; **rendered only when speech recognition is supported** on the device/browser |
| `Estimer` (`auto_awesome`) | Primary pill button | Check quota, call AI Edge Function with text input (via loading/`08` state), and **navigate to `09` (Résultat du repas)** per Section 4 *(Note: mockup `13` shows inline result + `Terminé`; app navigates to `09` so user gets full editing, correction, and favorite support)* |

---

## 3. Daily Tracking (`14`–`16`, plus `24` dark theme)

### 14. Accueil (`14._accueil` & `24._accueil_mode_sombre`)
| Element | Type | Action |
|---|---|---|
| Streak pill (`X j`) | Badge | Displays current logging streak (optionally tap → `17` Progrès) |
| Week day selector (`Lun`..`Dim`) | 7 day buttons | Select day in current week; refreshes calorie ring, macro bars, and `Repas du jour` (shows empty state if no meals) |
| *(Activity / steps card with `Connecter`)* | Card (in mockup) | **Hidden/removed** per Section 4 ("Hide the steps activity card.") |
| *(Required addition)* Hydration shortcut card | Interactive card | Displays today's water intake (`X ml / 2 000 ml`); tap navigates to `16` (Hydratation) |
| Meal cards (`Repas du jour`) | List cards | Tap any meal card to open `15` (Détail du repas) |
| Bottom Navigation (`5` items) | Tab bar | `Accueil`, `Progrès` (`17`), `Scanner` (`07`), `Aliments` (`19`), `Profil` (`21`) |

### 15. Détail du repas (`15._d_tail_du_repas`)
| Element | Type | Action |
|---|---|---|
| `Retour` (`arrow_back`) | Icon button | Return to `14` |
| `Ajouter aux favoris` (`favorite_border` / `favorite`) | Icon button (header) | Toggle favorite status in `favorites` table |
| `Modifier le repas` (`edit`) | Icon button (header) | Enter edit mode (adjust grams, portions, meal name/type, add/remove ingredients, save changes) |
| `Modifier` (next to `Ingrédients`) | Text button | *(Duplicate of header `edit` — see Open Question #2)* Triggers same edit mode or opens ingredient editor |
| `Ajouter aux favoris` / `Retirer des favoris` | Secondary button (bottom) | Same favorite toggle action (synced with header icon) |
| `Supprimer ce repas` | Danger button | Open in-app confirmation modal; on confirm, delete meal, items, and storage photo, then return to `14` |

### 16. Suivi de l'hydratation (`16._suivi_de_l_hydratation`)
| Element | Type | Action |
|---|---|---|
| `Retour` (`arrow_back`) | Icon button | Return to `14` or `21` |
| `+ 250 ml` (`1 verre`) | Quick-add card | Add `250 ml` to current day's water state & push to undo stack |
| `+ 500 ml` (`Petite bouteille`) | Quick-add card | Add `500 ml` to current day's water state & push to undo stack |
| `+ 750 ml` (`Gourde`) | Quick-add card | Add `750 ml` to current day's water state & push to undo stack |
| *(Required addition)* `Quantité personnalisée` | Button + numeric input (`ml`) | Add custom ml amount to current day's water state & push to undo stack |
| *(Required addition)* `Annuler` (Undo) | Secondary / icon button | Revert last water addition |
| `Enregistrer l'hydratation` | Primary button | Persist daily water total to `water_logs` in Supabase and return |

*(Default goal: `2 000 ml`.)*

---

## 4. Progress (`17`–`18`)

### 17. Progrès (`17._progr_s`)
| Element | Type | Action |
|---|---|---|
| `Semaine` / `Mois` | Segmented toggle | Switch period (7 days vs 30 days) for daily average, calorie-vs-target `recharts` bar chart, and macro split |
| *(Required addition)* `Suivi du poids` card/link | Interactive card | Navigate to `18` (Suivi du poids) |
| Bottom Navigation (`5` items) | Tab bar | `Accueil` (`14`), `Progrès`, `Scanner` (`07`), `Aliments` (`19`), `Profil` (`21`) |

### 18. Suivi du poids (`18._suivi_du_poids`)
| Element | Type | Action |
|---|---|---|
| `Retour` (`arrow_back`) | Icon button | Return to `17` or `21` |
| `Ajouter mon poids` | Primary button | Open in-app modal/sheet with weight input (`kg`, `step="0.1"`) + date; save to `weight_logs` and update `profiles.current_weight` & 30-day `recharts` chart |

---

## 5. Foods & Profile (`19`–`23`)

### 19. Aliments (`19._aliments`)
| Element | Type | Action |
|---|---|---|
| `Créer un aliment` (`+`) | Icon button | Navigate to `20` (Créer un aliment ou recette) |
| `Rechercher un aliment ou une recette…` | Search input | Filter current tab items by name in real time |
| `Favoris` / `Récents` / `Mes aliments` | Tab buttons | Switch list source (`favorites`, recent logged foods/meals, user-created `foods`) |
| Food/Recipe row or `+` button | Interactive row / button | Open portion & meal-type selector bottom sheet → `Ajouter au journal` logs to `meals` + `meal_items` (in `Mes aliments`, also provides `Modifier` → `20`) |
| Bottom Navigation (`5` items) | Tab bar | `Accueil` (`14`), `Progrès` (`17`), `Scanner` (`07`), `Aliments`, `Profil` (`21`) |

### 20. Créer un aliment ou recette (`20._cr_er_un_aliment_ou_recette`)
| Element | Type | Action |
|---|---|---|
| `Retour` (`arrow_back`) | Icon button | Return to `19` |
| `Aliment` / `Recette` | Segmented toggle | Switch between standalone food (manual kcal & macros) and recipe (totals computed from `recipe_items`) |
| `Ajouter une photo (optionnel)` | Upload button | Pick/take optional photo via `@capacitor/camera` (or web fallback) |
| `Nom` | Text input | Required food/recipe name |
| `Portion` | Text input | Serving description (e.g., `1 bol (250 g)`) |
| `Calories (kcal)` | Numeric input | Manual in `Aliment` mode; read-only auto-computed sum in `Recette` mode |
| `Glucides` / `Protéines` / `Lipides` (`g`) | 3 numeric inputs | Manual in `Aliment` mode; read-only auto-computed sums in `Recette` mode |
| `+ Ajouter` (`Ingrédients de la recette`) | Button (Recette mode) | Open ingredient picker modal (search existing foods or enter custom ingredient + grams) to add to `recipe_items` |
| *(Required addition in edit mode)* Remove ingredient button | Icon button (per item) | Remove ingredient from recipe and recompute totals |
| `Enregistrer l'aliment` / `Enregistrer la recette` | Primary button | Validate and save to `foods` (and `recipe_items` if recipe) in Supabase; return to `19` |
| *(Required addition when editing)* `Supprimer` | Danger button | Confirm deletion in-app, delete food/recipe from Supabase, return to `19` |

### 21. Profil (`21._profil`)
| Element | Type | Action |
|---|---|---|
| `Paramètres` (`settings`) | Icon button | Navigate to `23` (Paramètres) |
| `Modifier les objectifs` | List row link | Navigate to `22` (Modifier les objectifs) |
| `Suivi du poids` | List row link | Navigate to `18` (Suivi du poids) |
| `Suivi de l'hydratation` | List row link | Navigate to `16` (Hydratation) |
| `Paramètres de l'application` | List row link | Navigate to `23` (Paramètres) |
| *(Required addition)* `Abonnement CalRepas+` | List row / badge | Shows plan status (Free remaining scans or Premium) → opens **Paywall** (or subscription management) |
| *(Required addition)* `Se déconnecter` | Button | Sign out of Supabase Auth, clear local session state, navigate to `02` |
| Bottom Navigation (`5` items) | Tab bar | `Accueil` (`14`), `Progrès` (`17`), `Scanner` (`07`), `Aliments` (`19`), `Profil` |

### 22. Modifier les objectifs (`22._modifier_les_objectifs`)
| Element | Type | Validation / Action |
|---|---|---|
| `Retour` (`arrow_back`) | Icon button | Return to `21` |
| `Objectif calorique` (`kcal`) | Numeric input + range slider | Synced; enforces minimum `1200 kcal` (women) or `1500 kcal` (men) |
| `Glucides` (`g`) | Numeric input + range slider | Synced (`50`–`400 g`) |
| `Protéines` (`g`) | Numeric input + range slider | Synced (`50`–`250 g`) |
| `Lipides` (`g`) | Numeric input + range slider | Synced (`20`–`150 g`) |
| `Poids cible` (`kg`, step `0.1`) | Numeric input | Enforces BMI `>= 18.5` for user's height |
| `Enregistrer les objectifs` | Primary button | Validate safety rules, save to `profiles`, return to `21` |

### 23. Paramètres (`23._param_tres`)
| Element | Type | Action |
|---|---|---|
| `Retour` (`arrow_back`) | Icon button | Return to `21` |
| `Unités` (`kg / cm`) | Static info row | Displays `kg / cm` (non-interactive; app uses metric units) |
| `Langue` (`Français`) | Static info row | Displays `Français` (non-interactive; French-only UI) |
| `Apparence` (`Clair` / `Sombre` / `Auto`) | Segmented toggle | Apply theme immediately and persist preference |
| *(`Rappels de repas` switch)* | Toggle (in mockup) | **Removed** per Section 4 ("Remove meal reminders for now.") |
| *(`Apple Santé / Google Fit · Connecté`)* | Row (in mockup) | *(Not in prompt — see Open Question #2)* Propose **removing** (out of scope) |
| *(Required addition)* `Gérer mon abonnement` | List row link | Open Paywall (if Free) or Google Play / RevenueCat subscription management (if Premium) |
| `Confidentialité` | List row link | Navigate to **Privacy Policy** screen (Section 5) |
| `À propos de CalRepas` (`v...`) | List row link / expandable | Open About modal/screen showing app version and medical disclaimer ("Valeurs estimées, ne remplace pas un avis médical") |
| `Supprimer mon compte` | Danger button | Open confirmation dialog (reminds user to cancel Play Store subscription separately); invokes server deletion of all rows, `meal-photos` files, and auth user; signs out to `02` |

---

## 6. Screens to Create (Missing from Mockups — Section 5)

| Screen | Entry Points | Elements & Actions |
|---|---|---|
| **Paywall** | Quota reached (`07`/`13`), `21` Profil, `23` Paramètres | `Fermer` (`close`); Monthly & Yearly plan cards (prices loaded from RevenueCat/Play Store, never hardcoded); `S'abonner` primary button; `Restaurer mes achats` button; links to **Conditions d'utilisation** & **Confidentialité** |
| **Mot de passe oublié** | `06` Connexion (`Mot de passe oublié ?`) | `Retour` (`arrow_back`); `Adresse e-mail` input; `Envoyer le lien` button (Supabase password reset email) |
| **Politique de confidentialité** | `23` Paramètres, Paywall, `06` | `Retour` (`arrow_back`); French privacy notice covering AI photo processing, Supabase storage, Open Food Facts, RevenueCat, and account deletion |
| **Suppression de compte (page web publique)** | Public URL (for Google Play Store) | Accessible without login; explains data deleted (`profiles`, meals, photos, auth), how to delete inside app or request deletion, and reminder to cancel store subscription separately |
| **Consentement IA (modal/écran)** | Before 1st photo sent to AI (`07`) | Explains photo is sent to server-side Gemini AI to estimate calories/macros; `Accepter et continuer` (saves consent & continues to `08`) and `Annuler` (returns to `07`) |

---

## Open Questions (Please review before Phase 1)

1. **Activity Levels on Screen `03` (3 cards vs 4 multipliers):**
   Mockup `03` displays **3** activity cards (`Sédentaire`, `Modérément actif`, `Très actif`), while Section 8 defines **4** Mifflin-St Jeor multipliers (`1.2 / 1.375 / 1.55 / 1.725`).
   - **Proposal:** Add a 4th card (`Légèrement actif — Sport 1 à 2 fois par semaine` → `1.375`) so all 4 multipliers are available. Do you prefer 4 cards or keeping 3 cards (e.g., `1.2 / 1.55 / 1.725`)?

2. **Mockup buttons/items not specified in `PROMPT_CALREPAS.md`:**
   - **Screen `09` (`more_horiz` button):** Propose opening an action sheet with *Ajouter/retirer des favoris*, *Changer le type de repas* (Petit-déjeuner / Déjeuner / Dîner / Collation), and *Ajouter un ingrédient* (alongside visible `×` remove buttons on ingredient rows). Does that work for you?
   - **Screen `15` (`edit` icon + `Modifier` text button):** Both appear on `15`. Propose having both trigger the same edit mode (or removing the `Modifier` text button to keep only the top-right `edit` icon). Which do you prefer?
   - **Screen `23` (`Apple Santé / Google Fit` row):** Since the steps card on `14` is hidden and health sync is out of scope, propose **removing** this row (leaving the `Rappels et santé` section removed since meal reminders are also removed). OK?

3. **Minor UI/UX gaps between mockups and Section 4:**
   - **Screen `05` (Objectif quotidien):** Has no `Retour` button in the mockup—should we add a top-left `arrow_back` button to go back to `04`?
   - **Screen `13` (Décrire):** Mockup shows an inline result preview + `Terminé` below the text box, whereas Section 4 states `"Estimer" returns the same result screen as 09`. Confirm we should navigate directly to `09` on `Estimer`.
   - **Screen `22` (Modifier les objectifs):** When macro sliders (`Glucides`, `Protéines`, `Lipides`) are adjusted, should `Objectif calorique` auto-update (`4×G + 4×P + 9×L`), or stay independent?

4. **Nutrition & Quota edge cases:**
   - **Goal vs Target Weight (`03` → `04`):** If `target_weight < current_weight`, should `04` pre-select `Perdre du poids` and warn if the user picks `Prendre de la masse` (and vice-versa)?
   - **AI Free Quota (`5` total):**
     - Do `Décrire un repas` (`13`) and `Scanner un plat` (`07`) share the same 5 free analyses total?
     - Should `Corriger l'analyse` (`10`) on an already-scanned meal be free (e.g., up to 2 corrections per meal) or count toward the 5 free analyses?
     - What daily cap do you want for Premium users (e.g., `30` or `50` AI analyses/day)?

5. **Icons & Fonts for offline Capacitor Android bundle:**
   `calrepas_design_system.md` mentions `Material Symbols Rounded` via CDN, while `PROMPT_CALREPAS.md` specifies `lucide-react`. To avoid external CDN dependencies inside the Android APK, is using `lucide-react` icons + locally bundled `Inter` font (`@fontsource/inter`) good for you?

6. **Optional user name (`03` / `21`):**
   Screen `21` shows a user name and avatar, while `03`/`06` don't ask for a name. Should we add an optional `Prénom` field on `03` (or fall back to the Google display name / email prefix on `21`)?

7. **Git repository setup:**
   There is no `.git` inside `d:\stitch_calrepas_ai_nutrition_tracker` yet (only on `D:\`). Should I initialize a local git repository at the workspace root (`d:\stitch_calrepas_ai_nutrition_tracker`) so each phase can be committed cleanly?
