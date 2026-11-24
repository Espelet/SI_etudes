# The dev stage serves local dependencies; the e2e stage additionally installs Chromium at build time.
FROM node:22-bookworm-slim AS dev
WORKDIR /app
COPY package.json package-lock.json ./
COPY frontend/package.json ./frontend/package.json
RUN DSFR_ACCEPT_LICENSE=1 npm ci
COPY frontend/ ./frontend/
COPY e2e/ ./e2e/
WORKDIR /app/frontend
EXPOSE 5173
CMD ["npm", "run", "dev"]

FROM dev AS e2e
RUN npx playwright install --with-deps chromium
CMD ["npm", "run", "test:e2e"]
