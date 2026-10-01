/** Present the service entry point and API availability feedback. */
import { useQuery } from '@tanstack/react-query';
import { getHealth } from '../api/health';

export function HomePage() {
  const health = useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => getHealth(signal),
    retry: false,
  });
  return (
    <div className="fr-container fr-py-6w fr-py-md-10w">
      <div className="fr-grid-row fr-grid-row--gutters">
        <div className="fr-col-12 fr-col-md-7">
          <h1>SI Études</h1>
          <p className="fr-text--lead">
            Plateforme de gestion et de suivi des études.
          </p>
          <p>
            Retrouvez votre portefeuille, suivez les échéances et accédez aux
            outils de votre profil dans un espace commun.
          </p>
        </div>
        <div className="fr-col-12 fr-col-md-5">
          <div className="fr-callout">
            <h2 className="fr-callout__title">Bienvenue</h2>
            <p className="fr-callout__text fr-mb-3w">
              Connectez-vous pour accéder à votre espace.
            </p>
            {health.isPending && <p role="status">Vérification du service…</p>}
            {health.isSuccess && (
              <div
                className="fr-alert fr-alert--success fr-alert--sm fr-mb-3w"
                role="alert"
              >
                <p>Connexion au service établie.</p>
              </div>
            )}
            {health.isError && (
              <div
                className="fr-alert fr-alert--error fr-alert--sm fr-mb-3w"
                role="alert"
              >
                <p>Service indisponible. Réessayez ultérieurement.</p>
              </div>
            )}
            <a className="fr-btn" href="/administration">
              Accéder à mon espace
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
