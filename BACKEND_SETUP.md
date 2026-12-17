# CalRepas — configuration backend et tests

Cette branche conserve les composants et les styles de l'interface. Elle ajoute les connexions backend nécessaires, mais les fonctions Supabase doivent être déployées et configurées dans le projet de l'application avant de fonctionner sur un appareil.

## 1. Mettre à jour la dépendance et le lockfile

Dans PowerShell :

```powershell
cd D:\stitch_calrepas_ai_nutrition_tracker
git fetch origin
git switch fix/functional-backend
cd app
npm install
npm run build
npx vitest run
```

`npm install` met à jour `app/package-lock.json` pour la nouvelle dépendance `@supabase/supabase-js`. Ne lance pas `npm ci` avant que ce lockfile soit à jour.

## 2. Variables côté navigateur

Créer ou compléter `app/.env.local` :

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

La clé Publishable est prévue pour le client. Ne mets jamais la clé Gemini ni la clé service_role dans ce fichier. Redémarre Vite après avoir modifié les variables.

## 3. Appliquer le schéma Supabase

Le projet Supabase existant peut être réutilisé. Avec le CLI :

```powershell
cd D:\stitch_calrepas_ai_nutrition_tracker
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

Ou ouvre SQL Editor dans le tableau de bord Supabase et exécute dans l'ordre les fichiers de `supabase/migrations/`.

Le schéma crée les tables profils, repas, ingrédients, aliments, recettes, favoris, hydratation, poids, utilisation IA et abonnements. Les règles RLS limitent les enregistrements à l'utilisateur connecté. Le bucket `meal-photos` est privé.

Vérifie aussi que le schéma `public` est exposé dans les paramètres Data API de Supabase.

## 4. Configurer les secrets serveur

Définis les secrets dans Supabase, jamais dans Vite :

```powershell
npx supabase secrets set GEMINI_API_KEY=YOUR_GEMINI_API_KEY GEMINI_MODEL=gemini-3.8-flash
```

Le modèle par défaut est `gemini-3.8-flash` : Google indique qu'il accepte les images et le texte, et prend en charge GenerateContent ainsi que la sortie structurée. Le modèle `gemini-2.5-flash` indiqué dans l'ancien exemple a été retiré de l'offre Gemini Platform le 20 octobre 2026.

Supabase fournit les variables de service aux Edge Functions. Ne copie jamais `SUPABASE_SERVICE_ROLE_KEY` dans l'application.

## 5. Déployer les Edge Functions

```powershell
npx supabase functions deploy analyze-meal
npx supabase functions deploy delete-account
```

Les deux fonctions exigent un JWT valide. `analyze-meal` vérifie le compte, contrôle le quota, appelle Gemini côté serveur et valide le résultat. `delete-account` supprime les données et les photos associées au compte.

## 6. Authentification

Dans Supabase Dashboard → Authentication :

- Active Email/Password.
- Configure les URLs de redirection autorisées, dont `http://localhost:5173/**` et l'URL de production.
- Pour le bouton Google, active le fournisseur Google et renseigne les identifiants OAuth fournis par Google Cloud. Configure également le callback Supabase dans Google Cloud.
- Selon ton choix de sécurité, garde la confirmation d'adresse e-mail activée. L'application affiche alors un message demandant de confirmer l'adresse avant la première connexion.

## 7. Vérification end-to-end

Après configuration et déploiement, vérifie dans cet ordre :

1. Créer un nouveau compte avec un profil masculin et des valeurs de test distinctes (par exemple 72 kg actuels et 77 kg cibles).
2. Confirmer l'e-mail si la confirmation est activée, puis se connecter.
3. Recharger la page et vérifier que le sexe, la taille, l'âge et les deux poids sont identiques.
4. Ajouter une pesée et une quantité d'eau, recharger et vérifier leur persistance.
5. Enregistrer un repas avec ingrédients et une photo, recharger et vérifier l'affichage de la photo et des données.
6. Modifier puis supprimer un repas et un aliment.
7. Tester une photo et une description de repas ; vérifier la réponse de Gemini et l'événement dans `ai_usage`.
8. Créer un second compte et vérifier qu'il ne peut lire ni modifier les données du premier.
9. Tester le changement de mot de passe via l'e-mail de récupération.
10. Tester la suppression du compte et vérifier que les lignes et photos associées disparaissent.

## Validation déjà obtenue

GitHub Actions a exécuté avec succès `npm ci`, `npm run build` et `npx vitest run` sur le code de cette branche le 17 décembre 2026 (run 50074024090). Cela valide l'installation, la compilation TypeScript/Vite et les tests unitaires existants. Le workflow vérifie également les types des deux Supabase Edge Functions avec Deno (après le commit qui introduit cette étape). Cela ne valide pas les appels réseau réels, la configuration Supabase, Gemini, ni le fonctionnement Android.

## Fonctions qui restent à intégrer ou à valider

- Le lecteur de code-barres / Open Food Facts n'est pas encore câblé ; l'écran est encore un placeholder.
- Les achats intégrés et les webhooks RevenueCat ne sont pas encore implémentés ; l'écran abonnement reste informatif.
- La capture photo utilise le sélecteur de capture du navigateur mobile. Le flux caméra Capacitor natif, le contrôle réel du flash et les permissions Android natives ne sont pas encore intégrés.
- La dictée utilise Web Speech du navigateur/appareil. La langue est sélectionnée à partir de la langue du navigateur (arabe ou français), mais la précision et la disponibilité doivent être testées sur ton téléphone.
- Les flows d'authentification, SQL, Edge Functions, build et Android doivent être testés dans le projet Supabase réel et sur appareil. Les commits de cette branche ne constituent pas une preuve de déploiement.

