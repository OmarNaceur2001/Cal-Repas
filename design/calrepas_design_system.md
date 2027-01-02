---
name: "CalRepas"
description: "Système de design minimaliste et lumineux pour l'application mobile de suivi nutritionnel par photo CalRepas."
---

## Overview

CalRepas est une application mobile iOS/Android de suivi des calories et macronutriments à partir d'une simple photo de repas. Son identité visuelle repose sur un minimalisme apaisant inspiré de Cal AI : beaucoup d'espace blanc, des cartes généreusement arrondies (24 px), des ombres douces, une typographie géométrique lisible et des chiffres de calories affirmés.

L'interface privilégie la clarté immédiate et la sérénité au quotidien : fond blanc cassé chaleureux (`#FAFAF7`), surfaces blanches pures (`#FFFFFF`), boutons principaux noir charbon (`#111111`) et un accent vert frais (`#2FBF71`) réservé à la progression et aux états positifs.

## Colors

La palette repose sur un contraste élevé entre le noir charbon et le blanc cassé, enrichi d'un vert frais pour la réussite et d'un code couleur fixe pour les trois macronutriments, identique en mode clair comme en mode sombre.

- **Primary :** Noir charbon (`#111111`) en mode clair, blanc pur (`#FFFFFF`) en mode sombre pour les boutons d'action principaux et l'anneau calorique.
- **Accent :** Vert frais (`#2FBF71`) pour les états positifs, la progression et les validations.
- **Macros :** Ambre (`#F59E0B`) pour les Glucides, Rouge corail (`#EF5B5B`) pour les Protéines, Bleu (`#3B82F6`) pour les Lipides.

```yaml
colors:
  accent: "#2FBF71"
  on-accent: "#063B1E"
  accent-soft: "#E8F8EF"
  macro-carbs: "#F59E0B"
  macro-carbs-soft: "#FEF3C7"
  macro-protein: "#EF5B5B"
  macro-protein-soft: "#FEE2E2"
  macro-fat: "#3B82F6"
  macro-fat-soft: "#DBEAFE"
  success: "#16A34A"
  on-success: "#272727"
  error: "#DC2626"
  on-error: "#FFFFFF"
  error-soft: "#FEE2E2"
  light:
    primary: "#111111"
    on-primary: "#FFFFFF"
    background: "#FAFAF7"
    on-background: "#111111"
    surface: "#FAFAF7"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F3F3EE"
    surface-container: "#ECECE6"
    surface-container-high: "#E2E2DA"
    on-surface: "#111111"
    on-surface-variant: "#6B7280"
    outline: "#9CA3AF"
    outline-variant: "#E5E7EB"
  dark:
    primary: "#FFFFFF"
    on-primary: "#111111"
    background: "#111214"
    on-background: "#F4F4F2"
    surface: "#111214"
    surface-container-lowest: "#1A1C1F"
    surface-container-low: "#22252A"
    surface-container: "#2A2E34"
    surface-container-high: "#333840"
    on-surface: "#F4F4F2"
    on-surface-variant: "#9CA3AF"
    outline: "#6B7280"
    outline-variant: "#2E3238"
```

## Typography

La famille **Inter** est utilisée sur l'ensemble de l'application pour sa géométrie nette et sa lisibilité exemplaire des chiffres (`tabular-nums`). Les valeurs de calories utilisent des graisses fortes (`700`) tandis que les libellés utilisent des graisses moyennes (`500`).

Icons: Material Symbols Rounded

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -1px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.75px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.75px
  headline-lg-mobile:
    fontFamily: "Inter"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Inter"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.4px
  headline-sm:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
```

## Layout & Spacing

L'application cible le format mobile portrait `390x844` avec une grille stricte de **8 px** (demi-pas de 4 px pour les micro-ajustements). Les marges latérales de page sont de `20px` à `24px`, les zones tactiles font au minimum `44px` de haut ou de large, et l'espace blanc respire généreusement autour de chaque bloc d'information.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 24px
  page-margin: 20px
```

## Elevation & Depth

La hiérarchie visuelle repose sur des surfaces contrastées (`#FFFFFF` sur fond `#FAFAF7` en mode clair, `#1A1C1F` sur `#111214` en mode sombre) accompagnées d'ombres ambiantes très douces (`0 4px 20px rgba(17, 17, 17, 0.04)`). Les bordures restent discrètes (`1px` sur `outline-variant`) uniquement pour les champs ou les boutons secondaires.

## Shapes

Les cartes principales adoptent un rayon de `24px` (`rounded-card`), les boutons principaux et pilules un rayon complet (`9999px`), et les vignettes ou champs internes un rayon de `16px` (`rounded-lg`) ou `12px` (`rounded-md`).

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 12px
  lg: 16px
  card: 24px
  full: 9999px
```

## Motion & Micro-interaction

Les transitions sont fluides, rapides et rassurantes : `120ms` pour les retours tactiles sur boutons et sélecteurs, `250ms` avec décélération douce pour l'ouverture des feuilles modales (`bottom sheet`) et l'animation des anneaux de progression.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  ring-progress:
    duration: 450ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
```

## Voice & Content Strategy

Toute l'interface est rédigée en **français** dans un ton chaleureux, direct et motivant, en tutoyant l'utilisateur (*« Prends ton repas en photo, on s'occupe du reste »*, *« Analyse de ton repas… »*).

- **Casse :** Phrase avec majuscule initiale sur les titres, boutons et libellés.
- **Unités :** `kcal` pour les calories, `g` pour les macronutriments, `kg` et `cm` par défaut.
- **Actions :** Verbes d'action clairs et concis (*« C'est parti »*, *« Corriger »*, *« Terminé »*, *« Ajouter mon poids »*).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **List** → `@components/list.html` — `list-single`, `list-two-line`, `list-leading-icon`, `list-trailing-action`, `list-interactive`, `list-interactive-2`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
