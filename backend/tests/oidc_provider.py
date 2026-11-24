"""Synthetic OIDC provider, runnable only against an explicitly named test environment.

Implements the code + PKCE exchange for browser tests, never imported by app.main.
No production authentication endpoint or bypass is added to the application.
"""

import base64
import hashlib
import json
import os
import secrets
import time
from urllib.parse import parse_qs, urlencode

import jwt
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse

if os.environ.get("TEST_IDENTITY_ENABLED") != "1" or not os.environ.get("POSTGRES_DB", "").endswith(
    "_test"
):
    raise RuntimeError(
        "The synthetic identity provider is restricted to explicit test environments"
    )

issuer = os.environ.get("TEST_OIDC_ISSUER", "http://localhost:8081")
frontend = os.environ.get("TEST_FRONTEND_ORIGIN", "http://localhost:5173")
private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
codes: dict[str, dict[str, str]] = {}
app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.get("/.well-known/openid-configuration")
def discovery() -> dict[str, object]:
    return {
        "issuer": issuer,
        "authorization_endpoint": f"{issuer}/authorize",
        "token_endpoint": f"{issuer}/token",
        "jwks_uri": f"{issuer}/jwks",
        "end_session_endpoint": f"{issuer}/logout",
        "response_types_supported": ["code"],
        "subject_types_supported": ["public"],
        "id_token_signing_alg_values_supported": ["RS256"],
        "code_challenge_methods_supported": ["S256"],
        "token_endpoint_auth_methods_supported": ["none"],
    }


@app.get("/jwks")
def jwks() -> dict[str, object]:
    key = json.loads(jwt.algorithms.RSAAlgorithm.to_jwk(private_key.public_key()))
    return {"keys": [{**key, "kid": "synthetic-key", "use": "sig", "alg": "RS256"}]}


@app.get("/authorize")
def authorize(
    client_id: str,
    redirect_uri: str,
    state: str,
    code_challenge: str,
    code_challenge_method: str,
    response_type: str,
    nonce: str = "",
) -> RedirectResponse:
    if (
        client_id != "si-etudes-web"
        or redirect_uri != f"{frontend}/auth/callback"
        or code_challenge_method != "S256"
        or response_type != "code"
    ):
        raise HTTPException(400, "Invalid test authorization request")
    code = secrets.token_urlsafe(24)
    codes[code] = {
        "challenge": code_challenge,
        "redirect_uri": redirect_uri,
        "nonce": nonce,
        "expires": str(time.time() + 60),
    }
    return RedirectResponse(f"{redirect_uri}?{urlencode({'code': code, 'state': state})}")


@app.post("/token")
async def token(request: Request) -> dict[str, object]:
    values = {key: value[0] for key, value in parse_qs((await request.body()).decode()).items()}
    code = codes.pop(values.get("code", ""), None)
    challenge = (
        base64.urlsafe_b64encode(hashlib.sha256(values.get("code_verifier", "").encode()).digest())
        .rstrip(b"=")
        .decode()
    )
    if (
        not code
        or code["challenge"] != challenge
        or code["redirect_uri"] != values.get("redirect_uri")
        or values.get("client_id") != "si-etudes-web"
        or values.get("grant_type") != "authorization_code"
        or float(code["expires"]) < time.time()
    ):
        raise HTTPException(400, "Invalid code or PKCE verifier")
    claims = {
        "iss": issuer,
        "sub": "central-test",
        "iat": int(time.time()),
        "exp": int(time.time()) + 600,
        "name": "Pilote recette",
        "email": "central@example.test",
    }
    return {
        "access_token": jwt.encode(
            {**claims, "aud": "si-etudes-api", "typ": "Bearer"},
            private_key,
            algorithm="RS256",
            headers={"kid": "synthetic-key"},
        ),
        "id_token": jwt.encode(
            {**claims, "aud": "si-etudes-web", "nonce": code["nonce"]},
            private_key,
            algorithm="RS256",
            headers={"kid": "synthetic-key"},
        ),
        "token_type": "Bearer",
        "expires_in": 600,
        "scope": "openid profile email",
    }


@app.get("/logout")
def logout(post_logout_redirect_uri: str = "") -> RedirectResponse:
    if post_logout_redirect_uri != f"{frontend}/":
        raise HTTPException(400, "Invalid logout redirect")
    return RedirectResponse(post_logout_redirect_uri)
