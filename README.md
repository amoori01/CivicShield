# CivicShield

Academic crime reporting and case tracking prototype. Use fictional data only; this is not an official reporting or emergency service.

## Project layout

- `frontend/` browser pages, styles, and JavaScript modules
- `backend/` PHP API, middleware, configuration, and services
- `database/` MySQL schema and fictional seed data
- `docs/` project documentation
- `docker/` PHP container build

## Local setup

1. Copy `.env.example` to `.env` and set local database credentials.
2. Run `docker compose up -d --build`.
3. Open <http://localhost:8080> (phpMyAdmin: <http://localhost:8081>).

AI runs in mock mode by default. The application scaffold is incomplete; features will be added incrementally.
