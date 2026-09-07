COMPOSE = docker compose
TEST_COMPOSE = docker compose -p si-etudes-tests -f docker-compose.yml -f docker-compose.test.yml

.PHONY: up down test-backend test-frontend lint typecheck format-check build-frontend check-migrations test-e2e smoke check provision-test-db
up:
	$(COMPOSE) up -d --build --wait
down:
	$(COMPOSE) down
test-backend:
	$(TEST_COMPOSE) up -d --wait postgres
	$(TEST_COMPOSE) run --build --rm backend uv run --frozen pytest
test-frontend:
	$(COMPOSE) run --build --rm --no-deps frontend npm test
lint:
	$(COMPOSE) run --build --rm --no-deps backend uv run --frozen ruff check .
	$(COMPOSE) run --build --rm --no-deps frontend npm run lint
typecheck:
	$(COMPOSE) run --rm --no-deps backend uv run --frozen mypy
	$(COMPOSE) run --rm --no-deps frontend npm run typecheck
format-check:
	$(COMPOSE) run --rm --no-deps backend uv run --frozen ruff format --check .
	$(COMPOSE) run --rm --no-deps frontend npm run format:check
build-frontend:
	$(COMPOSE) run --rm --no-deps frontend npm run build
check-migrations:
	$(TEST_COMPOSE) up -d --wait postgres
	$(TEST_COMPOSE) run --build --rm backend uv run --frozen pytest tests/integration/test_migrations.py
test-e2e:
	$(TEST_COMPOSE) up -d --build --wait frontend identity-test
	$(TEST_COMPOSE) run --rm backend uv run --frozen python -m tests.bootstrap_e2e
	$(TEST_COMPOSE) run --build --rm e2e
smoke:
	sh scripts/smoke-test.sh
check: test-backend test-frontend lint typecheck format-check build-frontend test-e2e
provision-test-db:
	sh scripts/provision-test-db.sh

.PHONY: identity-init up-identity up-dev-admin down-dev-admin dev-admin-logs
identity-init:
	python3 scripts/init-dev-identity.py
up-identity:
	$(COMPOSE) -f docker-compose.yml -f docker-compose.identity.yml up -d --build --wait
up-dev-admin:
	@test -f .local/identity.env && test -f .local/si-etudes-realm.json || $(MAKE) identity-init
	$(COMPOSE) -f docker-compose.yml -f docker-compose.identity.yml up -d --build --wait backend frontend keycloak pgadmin
	$(COMPOSE) -f docker-compose.yml -f docker-compose.identity.yml run --rm bootstrap-dev-admin
down-dev-admin:
	$(COMPOSE) -f docker-compose.yml -f docker-compose.identity.yml down
dev-admin-logs:
	$(COMPOSE) -f docker-compose.yml -f docker-compose.identity.yml logs backend frontend keycloak bootstrap-dev-admin

.PHONY: seed-demo
seed-demo:
	$(COMPOSE) -f docker-compose.yml -f docker-compose.identity.yml run --build --rm backend uv run --frozen python -m app.seed_demo

.PHONY: watch watch-dev-admin pgadmin
watch:
	$(COMPOSE) up --watch backend frontend
watch-dev-admin: up-dev-admin
	$(COMPOSE) -f docker-compose.yml -f docker-compose.identity.yml watch --no-up backend frontend
pgadmin:
	$(COMPOSE) up -d pgadmin

.PHONY: audit-db
audit-db:
	sh scripts/audit-db.sh
