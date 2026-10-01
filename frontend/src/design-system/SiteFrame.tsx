/**
 * Shared DSFR page frame: skip links, service identity, main content and institutional
 * footer.
 */
import type { PropsWithChildren } from 'react';
import { Link } from 'react-router-dom';

/** Common DSFR structure, independent of the user's business permissions. */
export function SiteFrame({ children }: PropsWithChildren) {
  return (
    <>
      <div className="fr-skiplinks">
        <nav className="fr-container" aria-label="Accès rapide">
          <ul className="fr-skiplinks__list">
            <li>
              <a className="fr-link" href="#contenu">
                Aller au contenu
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <header className="fr-header" role="banner">
        <div className="fr-header__body">
          <div className="fr-container">
            <div className="fr-header__body-row">
              <div className="fr-header__brand fr-enlarge-link">
                <div className="fr-header__brand-top">
                  <div className="fr-header__logo">
                    <p className="fr-logo">
                      République
                      <br />
                      Française
                    </p>
                  </div>
                </div>
                <div className="fr-header__service">
                  <Link to="/" title="Accueil — SI Études">
                    <p className="fr-header__service-title">SI Études</p>
                  </Link>
                  <p className="fr-header__service-tagline">
                    Gestion et suivi des études
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>
      <main id="contenu" tabIndex={-1} className="si-main">
        {children}
      </main>
      <footer className="fr-footer" role="contentinfo" id="pied-de-page">
        <div className="fr-container">
          <div className="fr-footer__body">
            <div className="fr-footer__brand fr-enlarge-link">
              <Link to="/" title="Accueil — SI Études">
                <p className="fr-logo">
                  République
                  <br />
                  Française
                </p>
              </Link>
            </div>
            <div className="fr-footer__content">
              <p className="fr-footer__content-desc">
                SI Études. Un espace commun pour créer, conduire et
                suivre les études.
              </p>
              <ul className="fr-footer__content-list">
                <li className="fr-footer__content-item">
                  <a
                    className="fr-footer__content-link"
                    href="https://legifrance.gouv.fr"
                  >
                    legifrance.gouv.fr
                  </a>
                </li>
                <li className="fr-footer__content-item">
                  <a
                    className="fr-footer__content-link"
                    href="https://info.gouv.fr"
                  >
                    info.gouv.fr
                  </a>
                </li>
                <li className="fr-footer__content-item">
                  <a
                    className="fr-footer__content-link"
                    href="https://service-public.gouv.fr"
                  >
                    service-public.gouv.fr
                  </a>
                </li>
                <li className="fr-footer__content-item">
                  <a
                    className="fr-footer__content-link"
                    href="https://data.gouv.fr"
                  >
                    data.gouv.fr
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="fr-footer__bottom">
            <p className="fr-text--sm fr-mb-0">
              Prototype de travail · SI Études
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
