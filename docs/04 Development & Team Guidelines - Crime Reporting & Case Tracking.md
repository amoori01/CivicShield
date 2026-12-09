# 04 Development & Team Guidelines

**CivicShield: AI-powered citizen assistance and public safety platform (Crime Reporting & Case Tracking for the Addis Ababa Police Commission)**

SWEN381 Academic Project · Team of 5

This document explains how we work together so that five people can build one system without breaking each other's code. Everyone must read it before writing code.

## 1. GitHub Repository Structure

One shared repository on GitHub (private, with all five members and the lecturer if required as collaborators).

```
civicshield/
  frontend/
    index.html  login.html  register.html
    report-crime.html  report-assistant.html  my-reports.html
    officer-dashboard.html  admin-dashboard.html
    css/   style.css
    js/    api.js  ui.js  auth.js  reports.js  assistant.js  dashboard.js  admin.js
    assets/  (images, icons)
  backend/
    config/       database.php  config.example.php
    middleware/   auth.php  csrf.php
    api/          auth.php  reports.php  report-status.php ...
    services/     geocoding.php  ai.php  validator.php  reference.php
  database/
    crime_reporting.sql   (schema + fictional seed data)
  docs/
    01-project-proposal.md  02-srs.md  03-architecture.md  04-team-guidelines.md
    screenshots/
  docker-compose.yml  .env.example  docker/  .github/workflows/ci.yml  .gitignore
  README.md
```

**Files that must never be committed:** `backend/config/config.php` (real passwords and API keys), `.env`, `vendor/`, `node_modules/`, uploaded files, editor settings. Commit only `config.example.php` with fake values.

## 2. Branching Strategy

We use a simple version of Git Flow.

| Branch | Purpose | Rules |
| --- | --- | --- |
| `main` | Stable, demo-ready code | Nobody commits directly. Updated only from `develop` by the team lead when the team agrees. |
| `develop` | Integration branch where finished features are combined | No direct commits. Only through pull requests. |
| `feature/<short-name>` | One task or feature | Created from `develop`, deleted after merge. Example: `feature/officer-live-search`. |
| `fix/<short-name>` | Bug fix | Created from `develop`. Example: `fix/status-transition-check`. |
| `docs/<short-name>` | Documentation only | Example: `docs/readme-setup`. |

**Rules**

- One branch per task. Keep branches short-lived (a few days at most).
- Pull the latest `develop` into your branch before opening a pull request.
- Protect `main` and `develop` on GitHub (require a pull request and at least one approval).

## 3. Commit Conventions

We follow the **Conventional Commits** specification. Every commit must identify the layer it changes in the first part of its scope so reviewers can tell whether the work is frontend, backend, or a full-stack change.

### Structure

```text
<type>(<layer>/<scope>): <subject>

[optional body]

[optional footer]
```

The scope starts with a layer prefix:

| Layer | Use for |
| --- | --- |
| `be` | Changes under `backend/` or backend behavior in `database/` |
| `fe` | Changes under `frontend/` |
| `be+fe` | One cohesive feature that changes both backend and frontend, or project-wide guidance/build configuration that applies to both layers |

The full scope is `<layer>/<feature>`, for example `be/auth`, `fe/auth`, or `be+fe/auth`. When one task includes frontend and backend work, keep that work together in the feature branch and use the `be+fe/` scope on commits that change both layers. If the changes can be reviewed independently, split them into separate commits with `be/` and `fe/` scopes.

| Type | Use for |
| --- | --- |
| `feat` | New feature |
| `fix` | Bug fix |
| `refactor` | Code refactoring |
| `perf` | Performance improvement |
| `test` | Adding or updating tests |
| `docs` | Documentation changes |
| `style` | Code style or formatting only, with no logic change |
| `chore` | Maintenance and dependency updates |
| `ci` | CI/CD changes |
| `build` | Build system changes |

### Examples

```bash
# Backend feature
git commit -m "feat(be/auth): add citizen login endpoint"

# Frontend feature
git commit -m "feat(fe/dashboard): add case summary widget"

# Full-stack feature
git commit -m "feat(be+fe/auth): add role-based account access"

# Backend fix with a body and task reference
git commit -m "fix(be/registration): reject duplicate email addresses

Check the unique email constraint when creating a citizen account.

Refs: FR-02"

# Project-wide documentation
git commit -m "docs(be+fe/team-guidelines): define layer-aware commit scopes"

# CI and container setup
git commit -m "ci(be+fe/docker): add build and startup checks"
```

For a breaking API change, add `!` after the type and explain the impact in a `BREAKING CHANGE:` footer.

### Rules

1. Use imperative mood: `add feature`, not `added feature`.
2. Always include a layer prefix in the scope: `be/`, `fe/`, or `be+fe/`.
3. Keep the subject under 72 characters, with no period at the end.
4. Separate the subject from the body with a blank line.
5. Reference the relevant requirement or YouTrack card in the footer when one exists.
6. Keep commits small and focused on one logical change. Never commit broken code, passwords, or API keys.

## 4. Pull Request Guidelines

1. Open a pull request from your feature branch into `develop`.
2. Title follows the commit format, for example `feat(be+fe/dashboard): add live case filters`.
3. Description must include: what you did, which requirement IDs it covers (for example FR-14), how to test it, and screenshots for UI changes.
4. Before opening the PR, check the self-review list below.
5. At least **one teammate** reviews and approves. The author does not merge their own PR without approval.
6. Reviewers answer within 24 hours, give specific and polite comments, and test the feature locally when possible.
7. Wait for the GitHub Actions CI check to pass, resolve all comments, then merge (squash merge is recommended) and delete the branch.

**Self-review checklist (author)**

- The feature works in the Docker environment (docker compose up) and the browser console has no errors.
- No PHP warnings or notices.
- Validation exists on the client and on the server.
- Prepared statements are used. Output is escaped.
- Role and login checks are in place on the server.
- No secrets, debug code, or unused files are committed.
- The page looks correct on mobile and desktop widths.

## 5. Coding Standards

**General**

- Names and comments in English. Clear names over short names.
- Small functions that do one job. No copied and pasted blocks; move shared code into helpers.
- Remove debug output (`var_dump`, `console.log`) before committing.

**PHP**

- Follow PSR-12 style: 4 spaces, one statement per line, opening tag at the top of each file.
- Variables and functions in `camelCase`; classes in `PascalCase`; constants in `UPPER_CASE`.
- Every API file starts with the login and role check from `middleware/auth.php`.
- Always use PDO prepared statements. Never put variables directly in SQL.
- Always return JSON with the correct HTTP status code using one shared response helper.
- Validate every input on the server, even if JavaScript already validated it.
- Escape output with `htmlspecialchars()`.

**JavaScript**

- ES6: `const` and `let` (no `var`), arrow functions, `async/await` with `try/catch`.
- Use the shared `api.js` helper for every `fetch` call.
- Show user text with `textContent`, not `innerHTML`.
- One responsibility per file. Do not repeat code between files.

**HTML and CSS**

- Semantic elements (`header`, `nav`, `main`, `section`, `footer`); every input has a `<label>`.
- Mobile-first CSS with variables for colors and spacing; class names in `kebab-case`.
- Never rely on color alone: status badges must show text. Keep visible focus outlines and good contrast.

**SQL and database**

- Tables in `snake_case` plural (`reports`); columns in `snake_case`; primary key `id`; foreign keys `table_id`.
- Changes to the schema are made in `crime_reporting.sql` and announced in the group chat.

## 6. Task Assignments

Names are placeholders. Everyone must understand the whole workflow and be able to explain their own code in the presentation.

| Member | Main responsibility | Specific tasks | Requirements |
| --- | --- | --- | --- |
| **Omer** | Authentication, roles, project management | **Front-end:** login.html, register.html, auth.js.&#32; **Back-end:** registration, login, logout, sessions, role middleware, CSRF, user table. Also: README, merge approvals, report writing coordination | FR-01 to FR-05, NFR-01, NFR-04, NFR-05 |
| **Hanania** | Database and citizen reporting | **Front-end:** citizen report form, my-reports page and timeline, AI assistant chat page (report-assistant.html, assistant.js) and draft review.&#32; **Back-end:** final schema and seed data, report API (POST, GET own, PUT, DELETE), reference numbers. Chat page support (**with Omer**) | FR-06 to FR-12, FR-30 to FR-40 (chat page), NFR-13 |
| **Yeabsira** | Officer dashboard and async features | **Front-end:** officer-dashboard.html and dashboard.js (live search, filters, status update screen, notes).&#32; **Back-end: **report list and search endpoint, status update endpoint, status transition rules, history records | FR-13 to FR-19 |
| **Marti & Omer** | Admin, statistics, external services | **Front-end:** admin-dashboard.html and admin.js (users, incident types, and assignments screens), statistics charts with Chart.js; helps Fyori with shared components (tables, forms, modals).&#32; **Back-end:** admin endpoints, statistics endpoint, geocoding service with fallback, AI service for the Reporting Assistant (prompt, validation, fallback), optional officer AI triage | FR-20 to FR-28, FR-30 to FR-40 (AI service) |
| **Fyori** | Frontend quality, accessibility, testing | **Front-end:** shared style.css and layout, responsive design, index.html, accessibility pass, mobile testing of every page, shared JS helpers (`api.js`, `ui.js`). Also: test plan, bug tracking, presentation slides and demo script | NFR-06 to NFR-10 |

**Front-end rule:** every member builds the pages of their own module, using the shared `style.css` and the helpers `api.js` and `ui.js` instead of writing their own styles. The Member 5 front-end owner publishes these shared files in phase 1 so that everyone can build on them.

**Shared tasks:** project report (each member writes the section about their module), presentation (each member presents their part), and testing each other's features.

## 7. Development Workflow

**Phases (adjust to your deadline)**

| Phase | Goal | Done when |
| --- | --- | --- |
| 1. Setup | Repository, environment, database, folder structure, login working | All members can start the project with docker compose up |
| 2. Core features | Report submission, officer dashboard, status update, admin basics | Full workflow works end to end with seed data |
| 3. Async and external services | Live search, async status update, geocoding with fallback, AI Reporting Assistant (chat, draft, confirm) | Two async features and the AI assistant demonstrated with network requests visible |
| 4. Extras | Statistics, AI triage (optional), notifications (optional) | Only started if phases 1 to 3 are stable |
| 5. Polish and testing | Validation, security review, responsive and accessibility fixes, no console errors | Demo checklist passes |
| 6. Submission | README, report, slides, rehearsal | Everything submitted and rehearsed twice |

**Daily workflow for every member**

1. `git checkout develop` then `git pull` to get the latest code.
2. `git checkout -b feature/your-task` to start your task.
3. Work in small steps, test locally, and commit often with the correct message format.
4. `git pull origin develop` into your branch, fix conflicts, test again.
5. Push your branch and open a pull request.
6. Get a review, fix comments, merge, and delete the branch.

**Team communication**

- One group chat for quick questions and one shared task board (GitHub Projects or Trello) with columns To Do, In Progress, In Review, Done.
- Short meeting at least twice a week: what I finished, what I will do next, what blocks me.
- Any change to the database schema, an API endpoint, or the shared CSS is announced in the chat before merging.
- If you are blocked for more than a day, ask for help early.

**Definition of done (a task is finished only when)**

- It meets its requirement IDs from the SRS.
- It works with seed data and has been tested by another member.
- There are no PHP warnings or console errors.
- It is merged into `develop` through an approved pull request.

**Demo readiness checklist (for the final week)**

- Database persistence shown after refresh.
- Login and role protection shown (a citizen is blocked from the officer dashboard).
- One valid and one invalid form submission shown.
- Desktop and mobile layouts shown.
- Two async features shown with the request, response, and visible change.
- One design decision and one limitation prepared (for the AI: suggestions are not verified facts, and the normal form is the fallback).
- Test accounts for each role listed in the README.

## 8. Docker and CI/CD Rules

**Owners** (change the names after the team meeting; each owner has the other as backup)

| Area | Owner | Tasks |
| --- | --- | --- |
| Docker | **Omer** | `docker-compose.yml`, `docker/Dockerfile`, `.env.example`, database loading, setup steps in the README |
| CI/CD | **Omer** | `.github/workflows/ci.yml`, release workflow, branch protection settings |

**Docker rules**

- Install Docker Desktop. Copy `.env.example` to `.env` before the first start.
- Start: `docker compose up -d --build`, then open http://localhost:8080. phpMyAdmin is at http://localhost:8081.
- Stop: `docker compose down`. Reset the database to the seed data: `docker compose down -v`. See errors: `docker compose logs -f web`.
- The database host in the PHP config is `db`, not `localhost`.
- After changing `database/crime_reporting.sql`, reset the database with `docker compose down -v` and tell the team in the group chat.
- Do not change files inside a running container by hand. Change `docker/Dockerfile` or `docker-compose.yml` through a pull request and announce it, because everyone must rebuild.
- If Docker does not run on a teammate's computer, use XAMPP with the same PHP version and ask the Docker owner for help.

**CI/CD rules**

- The GitHub Actions workflow runs on every push and pull request to `develop` and `main`. It checks PHP syntax, JavaScript syntax, that no secrets are committed, that Docker builds, and that the login page answers after the containers start.
- A pull request can be merged only when the CI check is green. Branch protection enforces this on `main` and `develop`.
- If CI fails on your branch, read the log in the Actions tab, fix it, and push again. Never merge a red pull request and never turn the checks off to get a merge.
- Release: when the demo version is ready, the team lead tags `main` (for example `v1.0`). The release workflow packages the source code and the SQL file into a zip as a backup for the demo.
- Add GitHub secrets (such as an AI API key) in the repository settings, never in the code.

## 9. AI Reporting Assistant Work Plan

The AI Reporting Assistant is the main AI feature. It is built on top of a working normal report form, never instead of it. See the Architecture Document, section 12, for the flow and the API contract.

| Part | Owner | Tasks |
| --- | --- | --- |
| AI service and endpoint | **Marti** | `services/ai.php`, `api/ai-chat.php`, prompt rules, JSON validation, timeout, live and mock modes |
| Chat page | **Hanania** | `report-assistant.html`, `assistant.js`, editable draft form, Confirm button that sends the draft to `POST /api/reports.php` with `ai_assisted`, fallback to the normal form |
| Layout and accessibility | **Fyori** | Chat layout on mobile and desktop, keyboard use, labels, status messages as text, tests of the failure cases |
| Security review | **Omer** | CSRF, role check, input limits, no secrets in code, prompt injection tests |

**Build order**

1. The normal report form works from start to finish.
2. The chat works in mock mode (fixed answers, no API key needed).
3. The chat works with the live AI API.
4. Extras (Amharic, voice, officer triage) only if the core is stable.

**Rules**

- `.env` holds `AI_MODE` (`live` or `mock`) and `AI_API_KEY`. `.env.example` has `AI_MODE=mock` and an empty key. Never commit a real key. Use GitHub secrets for anything CI needs.
- CI and the Docker smoke test use mock mode only. They must never call the paid API.
- The prompt rules live in one file, `backend/services/prompts/report-assistant.txt`. Changes go through a pull request, because they change the behavior of the whole feature.
- Keep a test set of fictional messages in `docs/ai-test-messages.md`: a theft, a robbery, vandalism, a message with missing details, an emergency, an off-topic message, an attempt to give the AI new instructions, a very long message, and one Amharic message. Every change to the AI code is tested with this set.
- Use only fictional people, places, and phone details in tests and in the demo.
- Demo plan: use live mode, keep mock mode as the backup, and record a short video of the working assistant in case the internet fails.
