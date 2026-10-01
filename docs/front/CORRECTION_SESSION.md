# Correction des déconnexions périodiques — 1er octobre 2026

Le frontend désactivait le renouvellement silencieux OIDC, puis retirait
l’utilisateur à l’expiration du jeton d’accès. Une durée de jeton de cinq minutes
provoquait donc un retour à la connexion malgré une session fournisseur valide.

Le renouvellement automatique est activé dans `frontend/src/auth/AuthProvider.tsx`.
La bibliothèque OIDC échange le refresh token avant expiration. Un renouvellement
pour la même identité conserve le cache des requêtes et les écrans en cours.
Un changement d’identité, une déconnexion ou l’expiration définitive continue de
vider ce cache. Les durées de session fournisseur et les contrôles backend restent
applicables ; aucune migration, dépendance ou permission supplémentaire.

Fichiers de cette correction :

- `frontend/src/auth/AuthProvider.tsx` : configuration et traitement des événements.
- `frontend/src/auth/AuthProvider.test.tsx` : scénario de non-régression.
- `docs/front/CORRECTION_SESSION.md` : recette et limites.

## Recette

Le test utilise le vrai UserManager OIDC, une horloge simulée et des réponses HTTP
fictives. Sous React StrictMode, douze minutes et trois renouvellements de jetons
de cinq minutes conservent la session, la saisie et le cache. L’appel API suivant
utilise le dernier jeton. Le changement d’identité et la déconnexion vident le cache.
Un refresh refusé laisse le jeton valide utilisable, puis ferme la session à son
expiration.

Validation via les images Docker locales :

- Frontend : 122 tests réussis sur 123, dont le scénario OIDC. Échec hors du
  périmètre : `CentralWorkspace.test.tsx` recherche le tableau nommé
  « Carte de chaleur mensuelle ». Ce test emploie un contexte d’authentification
  de test et n’exécute pas le fournisseur modifié.
- ESLint, TypeScript et build frontend : réussis.
- Backend : 69 tests unitaires réussis ; 60 tests d’intégration exclus.
- Aucune modification backend ou de schéma ; migrations non relancées.
- Pas de recette E2E navigateur avec le fournisseur réel ; les échanges OIDC
  du test sont simulés. Les limites normales de session Keycloak restent actives.

Le fichier du fournisseur d’authentification est également synchronisé dans le
conteneur frontend local démarré. La source corrigée sera reprise au prochain build.
Recharger la page pour initialiser le gestionnaire avec la nouvelle configuration.
