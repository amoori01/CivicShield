# 02 Software Requirements Specification (SRS)

**CivicShield: AI-powered citizen assistance and public safety platform (Crime Reporting & Case Tracking for the Addis Ababa Police Commission)**

SWEN381 Academic Project · Version 1.0 · Fictional data only

This document says exactly what the system must do. Every requirement has an ID so the team can refer to it in tasks, commits, and tests. Priority: **M** = Must have, **S** = Should have, **O** = Optional (only if the core is finished).

## 1. Functional Requirements

### 1.1 Authentication and Accounts

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-01 | A visitor can register as a Citizen with full name, email, and password. | M |
| FR-02 | The system rejects duplicate emails and weak passwords (minimum 8 characters). | M |
| FR-03 | Users can log in and log out with email and password. | M |
| FR-04 | After login, users are sent to the page for their role (citizen portal, officer dashboard, admin panel). | M |
| FR-05 | The administrator can register, edit, deactivate, and delete officer accounts. | M |

### 1.2 Crime Reporting (Citizen)

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-06 | A citizen can submit a report with incident type, location, incident date, and description. | M |
| FR-07 | The form is validated in JavaScript (immediate feedback) and in PHP (data integrity). | M |
| FR-08 | The system generates a unique reference number (format CR-YYYY-NNNN) for each report. | M |
| FR-09 | A citizen can view the list of their own reports only. | M |
| FR-10 | A citizen can open a report and see its status and timeline of updates. | M |
| FR-11 | A citizen can edit or delete a report only while its status is Pending. | S |
| FR-12 | The report form shows a notice: for an emergency happening now, contact official emergency services. | M |

### 1.3 Report Management (Officer)

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-13 | An officer can view all reports on a dashboard sorted by priority and date. | M |
| FR-14 | An officer can search reports by keyword and filter by type, location, status, and priority without reloading the page (async). | M |
| FR-15 | An officer can open a report and read all details. | M |
| FR-16 | An officer can change a report status through an asynchronous request; the screen updates immediately (async). | M |
| FR-17 | An officer can add an investigation note to a report. | M |
| FR-18 | Every status change and note is saved in the report history with officer, time, and text. | M |
| FR-19 | Status changes follow the allowed transitions in Section 4 (business rules). | M |

### 1.4 Administration

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-20 | The administrator can view all reports and all users. | M |
| FR-21 | The administrator can assign a report to an officer and reassign it. | M |
| FR-22 | The administrator can add, edit, and delete incident types. | M |
| FR-23 | The administrator can view statistics: total reports, reports by status, by type, and by location (charts). | M |

### 1.5 External Services

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-24 | PHP sends the location text to OpenStreetMap Nominatim and stores approximate coordinates when available. | M |
| FR-25 | If the geocoding service fails or returns nothing, the report is still saved with the location text. | M |
| FR-26 | Officer triage: the system can send the description to an AI service to suggest a priority and summary for officers (async). | O |
| FR-27 | If the AI service fails, the system uses keyword rules for priority and leaves the category for manual selection. | O |
| FR-28 | AI output is validated on the server (category must exist, priority must be in the allowed list) and is shown only as a suggestion. | O |
| FR-29 | A citizen sees an in-account notification when the status of their report changes. | O |

### 1.6 AI Reporting Assistant (Citizen)

The assistant is the main AI feature. It only prepares a draft; the citizen decides what is saved.

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-30 | A logged-in citizen can open the AI Reporting Assistant and sees a welcome message that asks them to describe what happened. | M |
| FR-31 | The citizen describes the incident in free text. The assistant extracts the incident type, location, date, approximate time, and a short description (including stolen or damaged items). | M |
| FR-32 | The assistant asks one follow-up question at a time for each missing required detail (incident type, location, date, description). | M |
| FR-33 | The server limits each chat (maximum 10 turns, 1000 characters per message) and sends only the chat text to the AI service, never account details. | M |
| FR-34 | When enough details are collected, the assistant shows a draft report in an editable form with a suggested category. The citizen can change any field. | M |
| FR-35 | The draft shows the notice: AI suggestions are not verified facts, review before submitting. | M |
| FR-36 | The report is saved only after the citizen presses Confirm. The draft goes through the same server validation and the same POST /api/reports.php endpoint as the normal form. | M |
| FR-37 | If the citizen describes danger happening now (for example a weapon, injury, or an ongoing attack), the assistant shows a message to contact the official emergency services first and does not delay with more questions. | M |
| FR-38 | If the AI service fails, times out, or returns invalid output, the chat shows a clear message and opens the normal report form with the details already collected. | M |
| FR-39 | A report created with the assistant is marked ai\_assisted so officers can see it. | S |
| FR-40 | The assistant accepts messages in English. Amharic messages are accepted as a bonus if testing shows good quality. | O |

## 2. Non-Functional Requirements

| ID | Category | Requirement |
| --- | --- | --- |
| NFR-01 | Security | Passwords are stored with `password_hash()` and checked with `password_verify()`. |
| NFR-02 | Security | All SQL uses PDO prepared statements. |
| NFR-03 | Security | All user-submitted content is escaped with `htmlspecialchars()` when displayed. |
| NFR-04 | Security | Every protected page and API endpoint checks login and role on the server. |
| NFR-05 | Security | Session cookies are protected (HttpOnly) and session ID is regenerated on login. CSRF token is used on state-changing requests. |
| NFR-06 | Usability | Clear navigation, labeled inputs, helpful error messages that do not rely on color alone. |
| NFR-07 | Accessibility | Keyboard-usable controls, readable contrast, status shown as text (not only color). |
| NFR-08 | Responsiveness | Layout works on desktop, tablet, and mobile widths (CSS media queries). |
| NFR-09 | Performance | Search and status update responses appear in under 2 seconds on a local server. |
| NFR-10 | Reliability | No PHP warnings, broken links, or browser console errors in demonstrated flows. |
| NFR-11 | Reliability | External API failures never stop a report from being saved. |
| NFR-12 | Maintainability | Modular JavaScript, separated PHP files (config, api, middleware, services), consistent coding standards. |
| NFR-13 | Data | Database is normalized, uses foreign keys, and includes a clean `.sql` seed file with fictional records. |
| NFR-14 | Privacy | Only fictional personal data is used. No real crime data is collected or sent to external services. |
| NFR-15 | Portability | The whole system (PHP with Apache, MySQL, phpMyAdmin) starts with one command, docker compose up, and loads the seed data automatically. |
| NFR-16 | Quality (CI/CD) | A GitHub Actions pipeline runs on every push and pull request: PHP and JavaScript syntax checks, a check that no secrets are committed, and a Docker build. A pull request cannot be merged while the pipeline fails. |
| NFR-17 | AI safety | The AI can only suggest and fill a draft. It cannot save a report or change a status or role. Its output is checked on the server (category in the list, valid date, not in the future, length limits) and escaped before display. Citizen text is treated as untrusted (prompt injection). |
| NFR-18 | Reliability (AI) | The AI call has a timeout of about 15 seconds and the normal report form always works without it. The project has a mock AI mode (AI\_MODE=mock) with fixed answers for testing, CI, and as a backup during the demo. |

## 3. User Roles and Permissions

| Action | Guest | Citizen | Officer | Admin |
| --- | --- | --- | --- | --- |
| View home, login, register pages | Yes | Yes | Yes | Yes |
| Submit a report | No | Yes | No | No |
| View own reports and timeline | No | Yes | No | No |
| Edit or delete own Pending report | No | Yes | No | No |
| View all reports | No | No | Yes | Yes |
| Search and filter reports | No | No | Yes | Yes |
| Change report status and add notes | No | No | Yes (assigned or unassigned reports) | Yes |
| Assign reports to officers | No | No | No | Yes |
| Manage officer and citizen accounts | No | No | No | Yes |
| Manage incident types | No | No | No | Yes |
| View statistics dashboard | No | No | Yes (summary) | Yes (full) |

## 4. Business Rules

- **BR-01** Each report has exactly one citizen owner and one incident type.
- **BR-02** A citizen can see only their own reports. Officers and admins can see all reports.
- **BR-03** Reference numbers are unique and never reused.
- **BR-04** The incident date cannot be in the future. The description must be at least 20 characters.
- **BR-05** Allowed statuses: Pending, Under Review, Under Investigation, Resolved, Closed.
- **BR-06** Allowed transitions: Pending → Under Review → Under Investigation → Resolved → Closed. A report can also go from Pending or Under Review directly to Closed (with a required note, for example duplicate or invalid). A Closed report cannot be changed.
- **BR-07** Every status change must create a history record (who, when, old status, new status, note).
- **BR-08** Only an administrator can create officer accounts. Public registration always creates a Citizen.
- **BR-09** A report can be assigned to only one officer at a time.
- **BR-10** AI suggestions never change a report automatically. The assistant can only fill a draft, and only the citizen's Confirm button saves it (officer triage suggestions need an officer's confirmation). The server validates an AI-assisted report like any other report.
- **BR-11** Deleting a user is blocked if they own reports (deactivate instead).

## 5. Use Cases

| ID | Use case | Actor | Main flow | Alternative or error flow |
| --- | --- | --- | --- | --- |
| UC-01 | Register account | Guest | Open register page, enter details, submit, account created | Duplicate email or invalid input: show error |
| UC-02 | Log in | All users | Enter email and password, session created, redirect by role | Wrong credentials: generic error message |
| UC-03 | Submit report | Citizen | Open form, fill fields, JS validates, PHP validates and saves, reference number shown | Validation fails: errors shown, nothing saved. Geocoding fails: save text only |
| UC-04 | Track report | Citizen | Open My Reports, select report, view status and timeline | Report belongs to another user: access denied (403) |
| UC-05 | Search and filter reports | Officer | Type keyword or choose filter, fetch request, results update without reload | No results: show an empty-state message |
| UC-06 | Update report status | Officer | Select new status, optional note, async request, row and timeline update | Invalid transition: server rejects (422) and message shown |
| UC-07 | Add investigation note | Officer | Open report, type note, save, note appears in timeline | Empty note: validation error |
| UC-08 | Assign case | Admin | Select report, choose officer, save | Officer inactive: not selectable |
| UC-09 | Manage officers | Admin | Create, edit, deactivate officer accounts | Duplicate email: error |
| UC-10 | Manage incident types | Admin | Add, rename, delete type | Type in use: deletion blocked |
| UC-11 | View statistics | Admin, Officer | Open dashboard, charts load | No data: empty charts with message |
| UC-12 | Get AI triage suggestion | Officer (or system on submit) | Send description to AI, receive category, priority, summary, show as suggestion | AI fails: fallback rules, message shown |
| UC-13 | Report with the AI assistant | Citizen | Open the assistant, describe what happened, answer follow-up questions, review the draft report, edit if needed, press Confirm, PHP validates and saves, reference number shown | Emergency described: emergency notice shown first. AI fails: normal form opens with collected details. Validation fails: errors shown, nothing saved |

## 6. System Requirements

**Development and demo environment**

- Docker Desktop with Docker Compose (main environment). The containers run PHP 8.1 or newer with Apache, MySQL 8, and phpMyAdmin. XAMPP or Laragon with the same versions is an alternative if Docker does not run on a computer.
- PHP extensions: PDO MySQL, cURL, mbstring, JSON.
- Modern browser (Chrome, Edge, or Firefox, current version).
- Git and a GitHub account for every team member.
- Code editor such as VS Code.

**External services**

- OpenStreetMap Nominatim (geocoding). Respect its usage policy: send a User-Agent header and do not send many requests quickly.
- AI API for the Reporting Assistant (for example Gemini or Claude; needs an API key and internet during the demo). The API key is stored in a config or `.env` file that is never committed to GitHub.

**Libraries**

- Chart.js for dashboard charts. Leaflet is optional for maps. GitHub Actions runs the CI/CD checks.

## 7. System Constraints

- Must use HTML, CSS, JavaScript, PHP, and MySQL as required by the lecturer. Laravel only if the lecturer approves. The project must run with Docker Compose, and every pull request must pass the CI checks before merging.
- Must be a prototype with fictional data. It must not connect to real police systems.
- Team of five students with a fixed submission date, so scope is limited to one end-to-end workflow.
- Free external APIs have rate limits and may be unavailable, so every external call needs a fallback. The AI assistant is limited by API cost, rate limits, and internet access, so the normal report form must always work.
- Must demonstrate: persistence, authentication and role protection, one valid and one invalid form submission, and responsive layout.
- Known limitations to state in the presentation: fictional data, approximate geocoding, AI suggestions may be wrong, no real notifications (polling only).
