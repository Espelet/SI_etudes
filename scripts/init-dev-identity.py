"""Generate private, untracked development credentials and a Keycloak realm."""
import argparse
import json
import os
import secrets
from pathlib import Path
from urllib.parse import urlsplit

parser = argparse.ArgumentParser()
parser.add_argument("--frontend-origin", default="http://localhost:5173")
args = parser.parse_args()
origin = args.frontend_origin.rstrip('/')
parsed = urlsplit(origin)
if parsed.scheme not in ('http', 'https') or not parsed.hostname or parsed.path or parsed.query or parsed.fragment or parsed.username or parsed.password:
    parser.error("--frontend-origin doit être une origine HTTP(S), sans chemin ni identifiants")
origins = [origin]
if parsed.hostname in ('localhost', '127.0.0.1'):
    alias = '127.0.0.1' if parsed.hostname == 'localhost' else 'localhost'
    port = f':{parsed.port}' if parsed.port is not None else ''
    origins.append(f'{parsed.scheme}://{alias}{port}')
folder = Path(__file__).resolve().parent.parent / ".local"
folder.mkdir(mode=0o700, exist_ok=True)
if any((folder / name).exists() for name in ("identity.env", "si-etudes-realm.json")):
    parser.exit(1, "Les fichiers existent déjà ; aucune clé ni identité n'a été remplacée.\n")
password = secrets.token_urlsafe(24)
realm = {
    "realm": "si-etudes", "enabled": True, "registrationAllowed": False,
    "clients": [{"clientId": "si-etudes-web", "enabled": True, "publicClient": True,
        "standardFlowEnabled": True, "directAccessGrantsEnabled": False,
        "redirectUris": [f"{value}/auth/callback" for value in origins], "webOrigins": origins,
        "attributes": {"pkce.code.challenge.method": "S256", "post.logout.redirect.uris": "##".join(f"{value}/" for value in origins)},
        "protocolMappers": [{"name": "api-audience", "protocol": "openid-connect",
            "protocolMapper": "oidc-audience-mapper", "config": {
                "included.custom.audience": "si-etudes-api", "id.token.claim": "false", "access.token.claim": "true"}}]}],
    "roles": {"realm": [
        {"name": "RESPONSABLE_PROJET", "description": "Pointage et portefeuille personnel"},
        {"name": "OPERATEUR_ATELIER", "description": "Exploitation des dossiers atelier"},
        {"name": "CHEF_SECTION", "description": "Responsable de projet et pilotage de sa section"},
        {"name": "PILOTE_LOCAL", "description": "Pilotage local"},
        {"name": "PILOTE_CENTRAL", "description": "Pilotage multisites"},
        {"name": "ADMIN", "description": "Administration fonctionnelle"},
    ]},
    "users": [{"id": "11111111-1111-4111-8111-111111111111", "username": "pilote.central",
        "firstName": "Pilote", "lastName": "Développement", "email": "central@example.test",
        "emailVerified": True, "enabled": True,
        "realmRoles": ["ADMIN"],
        "credentials": [{"type": "password", "value": password, "temporary": False}]}],
}
contents = {
    "identity.env": "KC_BOOTSTRAP_ADMIN_USERNAME=admin\nKC_BOOTSTRAP_ADMIN_PASSWORD=" + secrets.token_urlsafe(24) + "\nDEV_CENTRAL_PASSWORD=" + password + "\n",
    "si-etudes-realm.json": json.dumps(realm, indent=2) + "\n",
}
for name, value in contents.items():
    with os.fdopen(os.open(folder / name, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w") as stream:
        stream.write(value)
print("Identité locale créée. Identifiant : pilote.central. Secrets dans .local/identity.env uniquement.")
print("Lancez ensuite : make up-dev-admin")
