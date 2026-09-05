COMPOSE = docker compose
TEST_COMPOSE = docker compose -p si-etudes-tests -f docker-compose.yml -f docker-compose.test.yml

.PHONY: up down test-backend test-frontend lint typecheck format-check build-frontend check-migrations test-e2e smoke check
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
	$(TEST_COMPOSE) up -d --build --wait frontend
	$(TEST_COMPOSE) run --build --rm e2e
smoke:
	sh scripts/smoke-test.sh
check: test-backend test-frontend lint typecheck format-check build-frontend test-e2e
