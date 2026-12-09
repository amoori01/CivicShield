# 05 Database Design Document

**CivicShield: AI-powered citizen assistance and public safety platform (Crime Reporting & Case Tracking for the Addis Ababa Police Commission)**

SWEN381 Academic Project · Version 1.0 · MySQL 8 · Fictional data only

This document defines how CivicShield stores and connects its data: six tables in one MySQL database named `crime_reporting`, used only through PDO prepared statements. The Architecture Document lists the key columns; this document is the full definition, and `database/crime_reporting.sql` must match it.

## 1. Design Overview

| Decision | Choice | Reason |
| --- | --- | --- |
| Database name | `crime_reporting` | Same name in the SQL file, the PHP config, and Docker |
| Engine | InnoDB | Foreign keys and transactions |
| Character set | `utf8mb4` with `utf8mb4_unicode_ci` | Stores Amharic and English text correctly |
| Normalization | Third normal form (3NF) | Incident types, status history, and assignments are in their own tables, so nothing is repeated |
| Naming | Tables in `snake_case` plural, primary key `id`, foreign key `<table>_id` | One style for the whole team. Exceptions: `officer_id` and `assigned_by` point to `users` |
| Changes | Edit `crime_reporting.sql` in a pull request and announce it in the group chat | Everyone resets with `docker compose down -v` |

## 2. Entity Relationship Diagram and Relationships

The diagram below shows the six tables and how they connect. A line with 1 on one side and N on the other means one row on the 1 side relates to many rows on the N side.

&#91;embedded content: CivicShield ERD · 6 tables, 9 relationships\]

Every report has one citizen owner and one incident type, and it owns its assignment, history entries, and notifications. The dashed line marks the columns in the three child tables that also point to users.

| From | To | Cardinality | Meaning |
| --- | --- | --- | --- |
| users | reports | 1 : N | A citizen submits many reports |
| incident\_types | reports | 1 : N | One incident type is used by many reports |
| reports | case\_assignments | 1 : 0..1 | A report has at most one current assigned officer |
| users | case\_assignments (`officer_id`) | 1 : N | An officer handles many reports |
| users | case\_assignments (`assigned_by`) | 1 : N | An admin assigns many reports |
| reports | report\_updates | 1 : N | A report has many history entries (status changes and notes) |
| users | report\_updates (`officer_id`) | 1 : N (optional) | An officer or admin makes many updates. The value is empty for the first entry, made when the citizen submits |
| users | notifications | 1 : N | A user receives many notifications |
| reports | notifications | 1 : N | A report causes many notifications |

## 3. Tables, Columns, and Data Types

### 3.1 users

| Column | Data type | Null | Key and default | Notes |
| --- | --- | --- | --- | --- |
| id | INT UNSIGNED | NO | PK, AUTO\_INCREMENT |  |
| full\_name | VARCHAR(100) | NO |  |  |
| email | VARCHAR(150) | NO | UNIQUE | Login name, saved in lowercase |
| password\_hash | VARCHAR(255) | NO |  | Output of `password_hash()`, never the password |
| role | ENUM('CITIZEN','OFFICER','ADMIN') | NO | DEFAULT 'CITIZEN' | Public registration always creates CITIZEN |
| is\_active | TINYINT(1) | NO | DEFAULT 1 | 0 = deactivated, cannot log in |
| created\_at | TIMESTAMP | NO | DEFAULT CURRENT\_TIMESTAMP |  |

### 3.2 incident\_types

| Column | Data type | Null | Key and default | Notes |
| --- | --- | --- | --- | --- |
| id | INT UNSIGNED | NO | PK, AUTO\_INCREMENT |  |
| name | VARCHAR(50) | NO | UNIQUE | For example Theft, Robbery, Vandalism |

### 3.3 reports

| Column | Data type | Null | Key and default | Notes |
| --- | --- | --- | --- | --- |
| id | INT UNSIGNED | NO | PK, AUTO\_INCREMENT |  |
| reference\_number | VARCHAR(20) | YES | UNIQUE | Format CR-YYYY-NNNN. Empty only for a moment inside the insert transaction (see section 6) |
| user\_id | INT UNSIGNED | NO | FK to users | The citizen who submitted the report |
| incident\_type\_id | INT UNSIGNED | NO | FK to incident\_types |  |
| location | VARCHAR(255) | NO |  | Text typed by the citizen, for example Bole, Addis Ababa |
| latitude | DECIMAL(9,6) | YES |  | From geocoding. Empty if the service fails |
| longitude | DECIMAL(9,6) | YES |  | From geocoding. Empty if the service fails |
| incident\_date | DATE | NO |  | Cannot be in the future (checked in PHP) |
| incident\_time | TIME | YES |  | Approximate time, often from the AI assistant |
| description | TEXT | NO |  | At least 20 characters |
| status | ENUM('Pending','Under Review','Under Investigation','Resolved','Closed') | NO | DEFAULT 'Pending' |  |
| priority | ENUM('Low','Medium','High','Urgent') | NO | DEFAULT 'Medium' | Suggested by AI triage or keyword rules, confirmed by an officer |
| ai\_summary | VARCHAR(500) | YES |  | Optional short summary for officers |
| ai\_assisted | TINYINT(1) | NO | DEFAULT 0 | 1 = created with the AI Reporting Assistant |
| created\_at | TIMESTAMP | NO | DEFAULT CURRENT\_TIMESTAMP | Submission date |
| updated\_at | TIMESTAMP | NO | DEFAULT CURRENT\_TIMESTAMP ON UPDATE CURRENT\_TIMESTAMP |  |

### 3.4 case\_assignments

| Column | Data type | Null | Key and default | Notes |
| --- | --- | --- | --- | --- |
| id | INT UNSIGNED | NO | PK, AUTO\_INCREMENT |  |
| report\_id | INT UNSIGNED | NO | FK to reports, UNIQUE | UNIQUE means one current officer per report. Reassigning updates this row |
| officer\_id | INT UNSIGNED | NO | FK to users | Must have role OFFICER and be active (checked in PHP) |
| assigned\_by | INT UNSIGNED | NO | FK to users | The admin who assigned the report |
| assigned\_at | TIMESTAMP | NO | DEFAULT CURRENT\_TIMESTAMP |  |

### 3.5 report\_updates

| Column | Data type | Null | Key and default | Notes |
| --- | --- | --- | --- | --- |
| id | INT UNSIGNED | NO | PK, AUTO\_INCREMENT |  |
| report\_id | INT UNSIGNED | NO | FK to reports |  |
| officer\_id | INT UNSIGNED | YES | FK to users | Officer or admin who made the change. Empty for the first entry (report submitted) |
| old\_status | ENUM (same values as reports.status) | YES |  | Empty for the first entry |
| new\_status | ENUM (same values as reports.status) | NO |  |  |
| note | TEXT | YES |  | Investigation note. Required when a report is closed early |
| created\_at | TIMESTAMP | NO | DEFAULT CURRENT\_TIMESTAMP |  |

### 3.6 notifications (optional feature)

| Column | Data type | Null | Key and default | Notes |
| --- | --- | --- | --- | --- |
| id | INT UNSIGNED | NO | PK, AUTO\_INCREMENT |  |
| user\_id | INT UNSIGNED | NO | FK to users | The citizen who receives it |
| report\_id | INT UNSIGNED | NO | FK to reports |  |
| message | VARCHAR(255) | NO |  | For example: Report CR-2026-0001 is now Under Review |
| is\_read | TINYINT(1) | NO | DEFAULT 0 |  |
| created\_at | TIMESTAMP | NO | DEFAULT CURRENT\_TIMESTAMP |  |

## 4. Primary and Foreign Keys

Every table has a single-column primary key named `id`. Foreign key columns use the same type, INT UNSIGNED, as the key they point to.

| Table | Foreign key | Points to | ON DELETE | Reason |
| --- | --- | --- | --- | --- |
| reports | user\_id | users(id) | RESTRICT | A user who owns reports cannot be deleted. Deactivate instead (BR-11) |
| reports | incident\_type\_id | incident\_types(id) | RESTRICT | A type in use cannot be deleted |
| case\_assignments | report\_id | reports(id) | CASCADE | Deleting a report removes its assignment |
| case\_assignments | officer\_id | users(id) | RESTRICT | Keeps the assignment record |
| case\_assignments | assigned\_by | users(id) | RESTRICT | Keeps the assignment record |
| report\_updates | report\_id | reports(id) | CASCADE | Deleting a report removes its history |
| report\_updates | officer\_id | users(id) | RESTRICT | Keeps the audit trail |
| notifications | user\_id | users(id) | CASCADE | Notifications have no meaning without the user |
| notifications | report\_id | reports(id) | CASCADE | Notifications have no meaning without the report |

All foreign keys use the default ON UPDATE RESTRICT, because ids never change.

## 5. Constraints and Indexes

**Constraints**

| Constraint | Table and column | Purpose |
| --- | --- | --- |
| NOT NULL | All required columns in section 3 | No half-filled records |
| UNIQUE | users.email, incident\_types.name, reports.reference\_number | No duplicate accounts, types, or reference numbers (BR-03) |
| UNIQUE | case\_assignments.report\_id | One current officer per report (BR-09) |
| ENUM | users.role, reports.status, reports.priority, report\_updates statuses | Only allowed values are stored (BR-05) |
| CHECK | reports: `CHAR_LENGTH(description) >= 20` | Minimum description length (BR-04) |
| CHECK | reports: latitude between -90 and 90, longitude between -180 and 180 | Valid coordinates |
| CHECK | reports: latitude and longitude are both empty or both filled | No half coordinates |
| FOREIGN KEY | See section 4 | Links stay valid |

**Rules the database cannot enforce (PHP checks them)**

- The incident date is not in the future (a CHECK cannot use today's date).
- Status changes follow the allowed transitions (BR-06).
- The assigned user has the OFFICER role and is active.
- Email format, password strength, and role permissions.

**Indexes**

| Index | Table (columns) | Used by |
| --- | --- | --- |
| PRIMARY | every table (id) | Lookups by id |
| uq\_users\_email | users (email) | Login |
| uq\_reports\_reference | reports (reference\_number) | Search by reference number |
| idx\_reports\_user | reports (user\_id) | Citizen's my-reports list |
| idx\_reports\_status | reports (status) | Officer status filter |
| idx\_reports\_type | reports (incident\_type\_id) | Officer type filter and statistics |
| idx\_reports\_priority\_date | reports (priority, created\_at) | Dashboard sorting by priority and date |
| idx\_updates\_report | report\_updates (report\_id, created\_at) | Report timeline |
| idx\_notifications\_user | notifications (user\_id, is\_read) | Polling for unread notifications |

InnoDB also creates an index on each foreign key column automatically. The keyword search uses `LIKE '%word%'`, which cannot use a normal index. This is fine for a prototype with a few hundred rows. A FULLTEXT index on description and location is a possible later improvement.

## 6. Business Rules in the Database

| Rule | How the database supports it |
| --- | --- |
| BR-01 One owner and one type per report | `user_id` and `incident_type_id` are NOT NULL foreign keys |
| BR-03 Reference numbers are unique | UNIQUE on `reference_number`. Generated inside the insert transaction: insert the report, then set `reference_number` to `CR-` + year + `-` + the id padded to 4 digits |
| BR-04 Valid description and date | CHECK on description length. The date rule is in PHP |
| BR-05 Allowed statuses | ENUM on status columns |
| BR-07 Every status change is recorded | One `report_updates` row per change, written in the same transaction as the status update |
| BR-09 One officer per report | UNIQUE on `case_assignments.report_id` |
| BR-11 Users with reports are not deleted | ON DELETE RESTRICT, and deactivation with `is_active` |

## 7. Seed Data and SQL File

`database/crime_reporting.sql` creates the database and tables in this order: users, incident\_types, reports, case\_assignments, report\_updates, notifications. It then inserts fictional data. Docker loads it automatically on the first start.

- 1 administrator, 2 officers, and 3 citizens. Emails end in `example.com`. Passwords are stored as hashes, and the test passwords are written in the README.
- 8 incident types: Theft, Robbery, Assault, Vandalism, Burglary, Fraud, Suspicious Activity, Other.
- About 12 reports in different statuses and areas (Bole, Piassa, Saris, Kazanchis, Megenagna), each with history rows, and 2 or 3 marked as AI-assisted.
- At least one report with an empty latitude and longitude, to test the geocoding fallback.

## 8. Main Queries

These show how the tables are used by the asynchronous features. All values come in as bound parameters (`?`), never joined into the SQL text.

**Live search and filter (officer dashboard)**

```sql
SELECT r.id, r.reference_number, t.name AS incident_type, r.location,
       r.status, r.priority, r.created_at
FROM reports r
JOIN incident_types t ON t.id = r.incident_type_id
WHERE r.status = ?
  AND r.incident_type_id = ?
  AND (r.reference_number LIKE ? OR r.location LIKE ? OR r.description LIKE ?)
ORDER BY FIELD(r.priority, 'Urgent', 'High', 'Medium', 'Low'), r.created_at DESC;
```

PHP adds each filter to the WHERE clause only when the officer used it.

**Status update with history (one transaction)**

```sql
START TRANSACTION;
SELECT status FROM reports WHERE id = ? FOR UPDATE;
-- PHP checks that the new status is an allowed transition
UPDATE reports SET status = ? WHERE id = ?;
INSERT INTO report_updates (report_id, officer_id, old_status, new_status, note)
VALUES (?, ?, ?, ?, ?);
COMMIT;
```

**Submit a report and set its reference number (one transaction)**

```sql
START TRANSACTION;
INSERT INTO reports (user_id, incident_type_id, location, latitude, longitude,
                     incident_date, incident_time, description, ai_assisted)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);
UPDATE reports
SET reference_number = CONCAT('CR-', YEAR(created_at), '-', LPAD(id, 4, '0'))
WHERE id = LAST_INSERT_ID();
INSERT INTO report_updates (report_id, officer_id, old_status, new_status)
VALUES (LAST_INSERT_ID(), NULL, NULL, 'Pending');
COMMIT;
```

**Dashboard statistics**

```sql
SELECT status, COUNT(*) AS total FROM reports GROUP BY status;

SELECT t.name, COUNT(*) AS total
FROM reports r JOIN incident_types t ON t.id = r.incident_type_id
GROUP BY t.id, t.name;

SELECT ai_assisted, COUNT(*) AS total FROM reports GROUP BY ai_assisted;
```
