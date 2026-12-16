# CivicShield

CivicShield is an academic prototype for community crime reporting and case tracking. It uses fictional demo data and is not an official reporting or emergency service.

## Start locally with Docker

Requirements: Docker Desktop (or Docker Engine) with the Compose plugin.

1. Copy `.env.example` to `.env`. The included values are for local development; use private credentials for any shared deployment.
2. Start the application with `docker compose up -d --build`.
3. Open the application at <http://localhost:8080>. phpMyAdmin is available at <http://localhost:8081>.
4. Sign in using one of these fictional accounts. The demo password for every account is `CivicShield!2026`.

| Role | Name | Email |
| --- | --- | --- |
| Administrator | Alem Tesfaye | `admin@example.com` |
| Police officer | Dawit Bekele | `officer@example.com` |
| Police officer | Hana Girma | `officer2@example.com` |
| Citizen | Selam Abebe | `citizen@example.com` |
| Citizen | Yonas Mekonnen | `citizen2@example.com` |
| Citizen | Meron Haile | `citizen3@example.com` |

The seed file also creates eight incident types, twelve fictional reports across Bole, Piassa, Saris, Kazanchis, and Megenagna, their history entries, assignments, and notifications.

The web and database images include the application files and initial SQL schema, so Docker can read them without host bind mounts. MySQL loads the schema when it first initializes an empty database volume. To include later SQL changes in an existing database, apply a migration or reset the local database with `docker compose down -v` and then `docker compose up -d --build`. **Resetting removes the local database volume and its contents.** Rebuild the images after changing frontend, backend, Docker, or SQL files with `docker compose up -d --build`.

Useful commands:

- `docker compose logs -f web` — view PHP/Apache logs
- `docker compose logs -f db` — view MySQL startup logs
- `docker compose down` — stop containers while keeping database data
- `docker compose exec db sh -c 'mysql -u "$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE" -e "SHOW TABLES; SELECT role, COUNT(*) FROM users GROUP BY role; SELECT COUNT(*) FROM reports;"'` — verify the six tables and seed rows

## Application structure

- `frontend/` — browser pages, styles, and JavaScript modules
- `backend/api/` — JSON endpoints
- `backend/middleware/` — session, role, and CSRF checks
- `backend/config/` — environment-backed database and AI settings; keep `config.php` private
- `backend/services/` — shared application services
- `database/crime_reporting.sql` — schema and fictional seed records
- `docker/` — PHP/Apache image and virtual host
- `.github/workflows/` — CI checks and tagged source releases
- `docs/` — requirements, architecture, data design, and team workflow

PHP requires 8.2 in Docker with PDO MySQL, cURL, and mbstring. AI mode defaults to `mock`; the local environment does not need an AI key.

## Authentication and account access

Citizens can register from the public registration page. The server assigns the citizen role; registration cannot create staff accounts. Administrators manage officer accounts from the Accounts area. Every protected page and API checks the current account and role, and inactive accounts are signed out on their next request. State-changing API requests require a session-bound CSRF token.

Use the application pages to sign in and exercise each role. Staff pages and endpoints require the appropriate role. Passwords are stored using PHP's password hashing functions; session cookies are HttpOnly, SameSite=Lax, and Secure when HTTPS is enabled.

## CI and release

GitHub Actions checks PHP and JavaScript syntax, checks tracked files for common secret files and key patterns, builds the web image, and starts the Docker services for an HTTP smoke check. CI uses mock AI mode and makes no paid API calls. The workflow runs for pushes and pull requests targeting `main` or `develop`.

When the team lead is ready to package a demo, push a version tag such as `v1.0.0`. The release workflow attaches a ZIP of the source and SQL schema to a GitHub release. Configure branch protection for `main` and `develop` in repository settings and require the CI check plus a teammate's pull request approval.

## Team workflow

Create one `feature/<short-name>` branch from `develop` for each task. Use commits such as `feat(auth): add citizen login`, open a pull request into `develop`, describe the requirements covered and how reviewers can verify the change, and wait for a teammate's approval and green CI before merging. Announce schema or shared API changes to the team before merge, as described in the development guidelines.

## Project references

See `docs/02 Software Requirements Specification (SRS) - Crime Reporting & Case Tracking.md` for requirements and `docs/04 Development & Team Guidelines - Crime Reporting & Case Tracking.md` for ownership and contribution rules.
