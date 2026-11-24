"""Validated environment configuration shared by the application and maintenance commands."""

from pydantic import Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import URL


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    postgres_host: str = "localhost"
    postgres_port: int = Field(default=5432, ge=1, le=65535)
    postgres_user: str = Field(min_length=1)
    postgres_password: SecretStr = Field(min_length=1)
    postgres_db: str = Field(min_length=1)
    database_connect_timeout: int = Field(default=3, ge=1, le=30)

    oidc_issuer: str = ""
    oidc_jwks_url: str = ""
    oidc_audience: str = "si-etudes-api"
    oidc_client_id: str = "si-etudes-web"
    oidc_allow_http: bool = False
    role_testing_enabled: bool = False

    @model_validator(mode="after")
    def validate_oidc(self) -> "Settings":
        if bool(self.oidc_issuer) != bool(self.oidc_jwks_url):
            raise ValueError("OIDC issuer et JWKS doivent être configurés ensemble")
        for url in (self.oidc_issuer, self.oidc_jwks_url):
            if url and not (
                url.startswith("https://") or (self.oidc_allow_http and url.startswith("http://"))
            ):
                raise ValueError("OIDC exige HTTPS hors développement explicite")
        if not self.oidc_audience or not self.oidc_client_id:
            raise ValueError("Audience et client OIDC obligatoires")
        return self

    @property
    def database_url(self) -> URL:
        return URL.create(
            "postgresql+psycopg",
            username=self.postgres_user,
            password=self.postgres_password.get_secret_value(),
            host=self.postgres_host,
            port=self.postgres_port,
            database=self.postgres_db,
        )
