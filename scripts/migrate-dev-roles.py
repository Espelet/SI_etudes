"""Update the existing private realm export without changing credentials."""

import json
import os
import tempfile
from pathlib import Path


def main() -> None:
    path = Path(__file__).resolve().parent.parent / ".local" / "si-etudes-realm.json"
    if not path.exists():
        print("Aucun export de realm local à migrer.")
        return
    realm = json.loads(path.read_text())
    removed = {"CHEF_BE"}
    roles = realm.get("roles", {}).get("realm", [])
    realm.setdefault("roles", {})["realm"] = [
        r for r in roles if r["name"] not in removed
    ]
    if not any(r["name"] == "CHEF_SECTION" for r in realm["roles"]["realm"]):
        realm["roles"]["realm"].append(
            {"name": "CHEF_SECTION", "description": "RP et pilotage de section"}
        )
    if not any(r["name"] == "ADMIN" for r in realm["roles"]["realm"]):
        realm["roles"]["realm"].append({"name":"ADMIN", "description":"Administration fonctionnelle"})
        for user in realm.get("users", []):
            user["realmRoles"] = ["ADMIN" if r == "PILOTE_CENTRAL" else r for r in user.get("realmRoles", [])]
    for user in realm.get("users", []):
        user["realmRoles"] = list(
            dict.fromkeys(
                "PILOTE_LOCAL" if r in removed else r
                for r in user.get("realmRoles", [])
            )
        )
    descriptor, temporary = tempfile.mkstemp(
        prefix="realm-", suffix=".json", dir=path.parent
    )
    try:
        with os.fdopen(descriptor, "w") as stream:
            json.dump(realm, stream, ensure_ascii=False, indent=2)
            stream.write("\n")
        os.replace(temporary, path)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)
    print(
        "Export local migré ; identités et mots de passe conservés. "
        "Le realm Keycloak actif n'est pas réimporté."
    )


if __name__ == "__main__":
    main()
