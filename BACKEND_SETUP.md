# CalRepas — configuration backend et validation

Cette branche conserve la stack et le design Vite + React + TypeScript. Les fonctions serveur sont ajoutées dans Supabase Edge Functions. Elles ne seront opérationnelles sur ton projet qu'après configuration et déploiement.

## 1. Récupérer la branche

Avant de changer de branche, vérifie tes modifications locales :

```powershell
cd D:\stitch_calrepas_ai_nutrition_tracker
git status --short
```

Si tu as des modifications locales non sauvegardées, protège-les :

```powershell
git stash push -u -m "local CalRepas changes before backend branch"
git fetch origin
git switch fix/functional-backend
```

Si la branche locale n'existe pas encore :

```powershell
git switch --track -c fix/functional-backend origin/fix/functional-backend
```

Puis installe et vérifie l'application :

```powershell
cd app
npm ci
npm run build
npx vitest run
```

Le `package-lock.json` est synchronisé. Tu n'as pas besoin de lancer `npm install`.

## 2. Configuration du navigateur

Créer ou compléter `app/.env.local` :

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Récupère le Project URL et la Publishable Key dans les réglages API du projet Supabase existant. La Publishable Key peut être présente dans le navigateur. Ne mets jamais `GEMINI_API_KEY` ou `SUPABASE_SERVICE_ROLE_KEY` dans `app/.env.local`.

Après modification du fichier, redémarre Vite :

```powershell
npm run dev -- --host 0.0.0.0
```

## 3. Appliquer les migrations à Supabase

Le projet Supabase déjà créé peut être réutilisé. Depuis le dossier racine du dépôt :

```powershell
cd D:\stitch_calrepas_ai_nutrition_tracker
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push --remote
```

La commande doit afficher le projet cible et les migrations avant de les appliquer. Vérifie le nom du projet affiché avant de confirmer.

Alternative : ouvre le SQL Editor du tableau de bord et exécute, dans l'ordre, les fichiers de `supabase/migrations/`.

Le schéma crée les profils, repas, ingrédients, aliments, recettes, favoris, historiques d'hydratation et de poids, journaux d'utilisation IA et abonnements. Les tables privées ont des règles RLS qui limitent les lignes à l'utilisateur connecté. Le bucket `meal-photos` est privé et ses chemins sont isolés par identifiant utilisateur.

Vérifie que le schéma `public` est exposé dans les paramètres Data API du projet.

## 4. Configurer Gemini comme secret serveur

Dans Supabase Dashboard → Edge Function Secrets, ajoute :

| Nom | Valeur |
|---|---|
| `GEMINI_API_KEY` | ta clé Google AI Studio / Gemini API |
| `GEMINI_MODEL` | `gemini-3.8-flash` |
| `FREE_DAILY_AI_LIMIT` | `10` (facultatif ; valeur par défaut : 10) |
| `PREMIUM_DAILY_AI_LIMIT` | `100` (facultatif ; valeur par défaut : 100) |

Tu peux également définir les secrets avec le CLI :

```powershell
npx supabase secrets set GEMINI_API_KEY=YOUR_GEMINI_API_KEY GEMINI_MODEL=gemini-3.8-flash FREE_DAILY_AI_LIMIT=10 PREMIUM_DAILY_AI_LIMIT=100
```

Ne partage pas cette clé dans GitHub, dans `.env.local` ou dans la conversation. La fonction serveur lit la clé avec `Deno.env.get`; elle ne l'envoie jamais au navigateur.

Le modèle configuré est `gemini-3.8-flash`. Google documente la prise en charge des images, du texte, de `GenerateContent` et des réponses structurées. Le modèle `gemini-2.5-flash` indiqué dans l'ancien exemple a été retiré de Gemini Platform le 20 octobre 2026.

## 5. Déployer les fonctions serveur

Depuis le dossier racine :

```powershell
npx supabase functions deploy analyze-meal
npx supabase functions deploy delete-account
```

Les deux fonctions exigent une session valide. `analyze-meal` vérifie l'utilisateur, applique le quota journalier, appelle Gemini côté serveur et valide le résultat structuré. `delete-account` supprime le compte Supabase Auth et ses photos ; les autres données sont supprimées par les relations en cascade.

La limite gratuite est de 10 analyses réussies par jour par défaut. La limite premium est de 100 par jour si un abonnement actif existe dans la table `subscriptions`. L'intégration RevenueCat qui doit alimenter cette table n'est pas encore terminée.

## 6. Activer l'authentification

Dans Supabase Dashboard → Authentication :

- Active Email/Password.
- Dans URL Configuration, ajoute `http://localhost:5173/**` comme URL de redirection locale.
- Pour les tests depuis ton téléphone, ajoute aussi l'URL LAN exacte de ton PC, par exemple `http://192.168.0.145:5173/**`, si tu utilises toujours cette adresse.
- Pour Google, active le fournisseur Google, renseigne les identifiants OAuth de Google Cloud et ajoute comme URI de redirection OAuth le callback Supabase affiché dans le tableau de bord : `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`.
- Laisse de préférence la confirmation d'adresse e-mail activée. Après inscription, l'application demande à l'utilisateur de confirmer son e-mail avant de se connecter.

## 7. Vérification de bout en bout

Après les migrations, secrets et déploiements :

1. Crée un nouveau compte et utilise un profil masculin avec des valeurs de test distinctes (par exemple 72 kg actuels et 77 kg cibles).
2. Confirme l'adresse e-mail si cette option est activée, puis connecte-toi.
3. Recharge l'application et vérifie le sexe, l'âge, la taille, les deux poids et les objectifs.
4. Ajoute une pesée et de l'eau ; recharge et vérifie que les valeurs sont toujours là.
5. Prends une photo ou sélectionne une image ; vérifie le résultat Gemini, corrige les ingrédients puis enregistre le repas.
6. Recharge et vérifie que le repas, les ingrédients et la photo sont toujours présents.
7. Modifie puis supprime un repas et un aliment.
8. Teste une description de repas et la dictée vocale.
9. Essaie un code-barres présent dans Open Food Facts. La caméra en direct nécessite HTTPS et un navigateur qui prend en charge BarcodeDetector ; la saisie manuelle du code reste disponible.
10. Crée un deuxième compte et vérifie qu'il ne peut pas lire ou modifier les données du premier.
11. Teste la récupération du mot de passe par e-mail.
12. Teste la suppression du compte et vérifie la disparition de ses lignes et photos.

## Validation automatique obtenue

GitHub Actions run **50075065625** sur le commit `7248406` a réussi le 17 décembre 2026 :

- `npm ci`
- `npm run build`
- `npx vitest run` — 5 tests unitaires existants
- `deno check --no-lock` sur `analyze-meal` et `delete-account`

Cela valide l'installation reproductible, la compilation frontend, les tests unitaires existants et les types Deno. Cela ne simule pas un compte Supabase réel et ne prouve pas les appels réseau externes, l'upload Storage, Gemini ou les permissions Android.

## Limites restantes

- Les achats intégrés et webhooks RevenueCat / Google Play ne sont pas encore implémentés ; l'écran abonnement reste informatif.
- Le flash matériel et la caméra native Capacitor ne sont pas intégrés. La capture photo utilise le sélecteur appareil photo / galerie du navigateur mobile.
- Le scanner de code-barres utilise BarcodeDetector lorsque le navigateur le prend en charge et une saisie manuelle en secours. La lecture par caméra nécessite HTTPS ; depuis l'URL LAN HTTP du développement, utilise la saisie manuelle.
- La dictée repose sur Web Speech fourni par le navigateur / appareil. La qualité et les langues disponibles dépendent du téléphone ; teste-la en conditions réelles.
- Les estimations de portions et de nutrition par image restent approximatives : une image seule ne permet pas de mesurer exactement le poids des aliments.

Aucune intégration externe ne doit être considérée comme validée avant son test dans le vrai projet Supabase et sur le vrai appareil Android.

## Caméra et lecteur de codes-barres

### Implémentation ajoutée

- Web : capture en direct avec getUserMedia, caméra arrière, prévisualisation vidéo, capture JPEG dont le grand côté est limité à 1280 px. Le choix depuis la galerie reste disponible.
- Capacitor natif : prise de photo avec @capacitor/camera et CameraSource.Camera. Le bouton Galerie utilise CameraSource.Photos.
- Web barcode : BarcodeDetector lorsqu'il existe, sinon @zxing/browser comme solution de repli.
- Android/iOS natif : @capacitor-mlkit/barcode-scanning avec caméra arrière et formats EAN/UPC/Code128.
- Recherche Open Food Facts conservée, avec messages pour produit introuvable ou nutrition incomplète.

### Caméra Web

getUserMedia exige HTTPS ou localhost. Une adresse LAN en HTTP ne suffit généralement pas pour la caméra du navigateur. Sur téléphone, utilise l'application native Capacitor ou une URL HTTPS.

Dans Chrome sur PC : ouvre http://localhost:5173, va sur Scanner un plat, autorise la caméra, vérifie l'aperçu puis appuie sur le déclencheur. Refuse ensuite la permission et vérifie le message d'erreur et le bouton Galerie.

### Générer les projets natifs

Le dépôt contenait une configuration Capacitor mais pas de projets Android/iOS. Après installation des dépendances :

~~~powershell
cd D:\stitch_calrepas_ai_nutrition_tracker\app
npx cap add android
npx cap sync android
~~~

iOS doit être généré et compilé sur macOS avec Xcode :

~~~bash
cd app
npx cap add ios --packagemanager CocoaPods
npx cap sync ios
~~~

### Permissions Android

Après npx cap add android, ouvre app/android/app/src/main/AndroidManifest.xml. Ajoute avant <application> :

~~~xml
<uses-permission android:name="android.permission.CAMERA" />
~~~

À l'intérieur de <application>, ajoute :

~~~xml
<meta-data android:name="com.google.mlkit.vision.DEPENDENCIES" android:value="barcode_ui" />
~~~

Puis exécute npx cap sync android.

### Permissions iOS

Après npx cap add ios --packagemanager CocoaPods, ouvre app/ios/App/Podfile et vérifie que la cible minimale est platform :ios, '15.5'. Ouvre ensuite app/ios/App/App/Info.plist et ajoute dans le dictionnaire racine :

~~~xml
<key>NSCameraUsageDescription</key>
<string>CalRepas utilise la caméra pour prendre des photos de repas et scanner les codes-barres.</string>
<key>NSPhotoLibraryUsageDescription</key>
<string>CalRepas permet de choisir des photos de repas dans la photothèque.</string>
<key>NSPhotoLibraryAddUsageDescription</key>
<string>CalRepas peut enregistrer les photos capturées dans la photothèque.</string>
~~~

Puis exécute npx cap sync ios.

### Test requis sur appareil réel

1. Autorise la caméra sur Chrome localhost.
2. Prends une photo et vérifie qu'une image arrive à l'écran d'analyse.
3. Teste un code EAN/UPC connu et un code absent d'Open Food Facts.
4. Refuse la permission et vérifie les messages d'erreur.
5. Répète sur Android/iOS natif après génération des projets et synchronisation Capacitor.

Important : ce commit ajoute les plugins natifs et les chemins de code, mais les projets android/ et ios/ n'existaient pas dans le dépôt. Il faut les générer localement, ajouter les permissions ci-dessus et exécuter cap sync avant une compilation native. Aucun appareil physique n'a été testé par cette modification.
