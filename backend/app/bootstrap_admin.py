"""Provision the first application administrator; no password is stored here."""

import argparse

from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.errors import DomainError
from app.db.session import build_engine
from app.modules.users.bootstrap import bootstrap_administrator
from app.modules.users.schemas import UserWrite


def main() -> None:
    parser = argparse.ArgumentParser(description="Initialiser le premier pilote central")
    parser.add_argument("--subject", required=True, help="Identifiant sub de l'utilisateur OIDC")
    parser.add_argument("--name", required=True)
    parser.add_argument("--email", required=True)
    args = parser.parse_args()
    settings = Settings()
    engine = build_engine(settings)
    try:
        with Session(engine, expire_on_commit=False) as session:
            user = bootstrap_administrator(
                session,
                settings.oidc_issuer,
                UserWrite(
                    subject=args.subject,
                    display_name=args.name,
                    email=args.email,
                    role_code="PILOTE_CENTRAL",
                ),
            )
            print(f"Pilote central initialisé : {user.id}")
    except DomainError as exc:
        parser.exit(1, f"{exc.message}\n")
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
