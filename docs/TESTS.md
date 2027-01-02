# CalRepas — Tests manuels

**Projet :** CalRepas  
**Document :** TESTS.md  
**Dernière mise à jour :** 02/01/2027  
**Statut global :** Tests en cours

## 1. Légende

| Symbole | Signification |
|:---:|---|
| ✅ | Testé et validé |
| ❌ | Testé, mais défectueux |
| ⬜ | Pas encore testé |
| N/A | Non applicable |

## 2. Tests manuels — Fonctionnalités principales

| Fonctionnalité | Web | Android | iOS |
|---|:---:|:---:|:---:|
| Inscription | ✅ | ⬜ | ⬜ |
| Connexion / déconnexion | ✅ | ⬜ | ⬜ |
| Mot de passe oublié | ✅ | ⬜ | ⬜ |
| Analyse d'une photo | ✅ | ⬜ | ⬜ |
| Analyse d'une description | ✅ | ⬜ | ⬜ |
| Code-barres (caméra) | ⬜ | ⬜ | ⬜ |
| Code-barres (saisie manuelle) | ⬜ | ⬜ | ⬜ |
| Enregistrer un repas | ✅ | ⬜ | ⬜ |
| Enregistrer puis recharger la page | ✅ | ⬜ | ⬜ |
| Suivi de l'eau | ✅ | ⬜ | ⬜ |
| Suivi du poids | ✅ | ⬜ | ⬜ |
| Langue française (FR) | ✅ | ⬜ | ⬜ |
| Langue arabe (AR) | ✅ | ⬜ | ⬜ |
| Langue anglaise (EN) | ✅ | ⬜ | ⬜ |
| Mode sombre | ✅ | ⬜ | ⬜ |

## 3. Tests — Caméra et unités de mesure

| Fonctionnalité | Web | Android | iOS |
|---|:---:|:---:|:---:|
| Autorisation d'accès à la caméra | ✅ | ⬜ | ⬜ |
| Activation du flash | ❌ | ⬜ | ⬜ |
| Désactivation du flash | ❌ | ⬜ | ⬜ |
| Conversion kg → lb | ❌ | ⬜ | ⬜ |
| Conversion lb → kg | ❌ | ⬜ | ⬜ |
| Conversion cm → ft / in | ❌ | ⬜ | ⬜ |
| Conversion ft / in → cm | ❌ | ⬜ | ⬜ |
| Sauvegarde des unités préférées | ⬜ | ⬜ | ⬜ |

## 4. Tests — Calculs et nutrition

| Fonctionnalité | Web | Android | iOS |
|---|:---:|:---:|:---:|
| Calcul de l'IMC | ✅ | ⬜ | ⬜ |
| Calcul du BMR | ✅ | ⬜ | ⬜ |
| Calcul du TDEE | ✅ | ⬜ | ⬜ |
| Calcul de l'objectif calorique | ✅ | ⬜ | ⬜ |
| Calcul des protéines | ✅ | ⬜ | ⬜ |
| Calcul des glucides | ✅ | ⬜ | ⬜ |
| Calcul des lipides | ✅ | ⬜ | ⬜ |
| Mise à jour des totaux après ajout d'un repas | ✅ | ⬜ | ⬜ |

## 5. Tests — Abonnement et paiement

| Fonctionnalité | Web | Android | iOS |
|---|:---:|:---:|:---:|
| Affichage de l'offre CalRepas+ | ⬜ | ⬜ | ⬜ |
| Affichage des prix et des périodes | ⬜ | ⬜ | ⬜ |
| Choix d'un abonnement | ⬜ | ⬜ | ⬜ |
| Paiement avec une transaction de test | ⬜ | ⬜ | ⬜ |
| Gestion d'un paiement refusé | ⬜ | ⬜ | ⬜ |
| Confirmation du paiement | ⬜ | ⬜ | ⬜ |
| Activation des fonctionnalités Premium | ⬜ | ⬜ | ⬜ |
| Annulation d'un abonnement | ⬜ | ⬜ | ⬜ |
| Restauration des achats | N/A | ⬜ | ⬜ |

**Remarque :** Le système de paiement doit encore être vérifié et son intégration définie pour chaque plateforme.

## 6. Tests — Compte et données

| Fonctionnalité | Web | Android | iOS |
|---|:---:|:---:|:---:|
| Modification du profil | ✅ | ⬜ | ⬜ |
| Modification des informations personnelles | ✅ | ⬜ | ⬜ |
| Persistance des données après reconnexion | ✅ | ⬜ | ⬜ |
| Synchronisation des données | ⬜ | ⬜ | ⬜ |
| Déconnexion sécurisée | ✅ | ⬜ | ⬜ |
| Suppression d'un compte de test | ⬜ | ⬜ | ⬜ |

## 7. Anomalies identifiées

| ID | Fonctionnalité | Problème constaté | Priorité | Statut |
|---|---|---|:---:|---|
| BUG-001 | Flash caméra | Le flash ne s'active pas correctement. | Critique | À corriger |
| BUG-002 | Conversion kg / lb | Le changement d'unité ne fonctionne pas. L'application reste en kilogrammes. | Haute | À corriger |
| BUG-003 | Conversion cm / ft / in | Le changement d'unité de taille ne fonctionne pas. | Haute | À corriger |
| BUG-004 | Paiement | Le parcours de paiement et l'activation de CalRepas+ restent à définir et à tester. | Critique | À vérifier |

## 8. Informations sur les tests

Pour chaque nouvelle session de test :

- **Date :**
- **Version de l'application :**
- **Commit Git :**
- **Plateforme :** Web / Android / iOS
- **Appareil :**
- **Navigateur / OS :**
- **Testeur :**

## 9. Conditions de validation

1. Une fonctionnalité ne peut être marquée ✅ qu'après un test réel réussi.
2. Une fonctionnalité non testée doit rester ⬜.
3. Chaque anomalie doit avoir un identifiant unique.
4. Une correction doit être suivie d'un nouveau test.
5. Une correction n'est considérée comme validée qu'après un test réussi sur la plateforme concernée.
6. La validation sur Web ne signifie pas automatiquement que la fonctionnalité fonctionne sur Android et iOS.

## 10. Checklist avant publication

- [ ] Tous les bugs critiques sont corrigés.
- [ ] Le flash fonctionne sur les appareils compatibles.
- [ ] Les conversions kg / lb fonctionnent.
- [ ] Les conversions cm / ft / in fonctionnent.
- [ ] Les préférences d'unités sont sauvegardées.
- [ ] Le scanner de codes-barres est validé.
- [ ] Les fonctionnalités nutritionnelles sont vérifiées.
- [ ] Le système de paiement est intégré et testé.
- [ ] Les abonnements sont correctement activés.
- [ ] Les tests Android sont terminés.
- [ ] Les tests iOS sont terminés.
- [ ] Aucun bug bloquant ne subsiste.

---

**Fin du document — CalRepas QA**