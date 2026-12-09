# 01 Project Proposal

**CivicShield: AI-powered citizen assistance and public safety platform (Crime Reporting & Case Tracking for the Addis Ababa Police Commission)**

SWEN381 Academic Project · Team of 5 · Prototype using fictional data only

## 1. Project Overview and Introduction

The Addis Ababa Police Commission receives incident reports from the community. Citizens need an easy way to report incidents and find out what happened afterwards, and officers need an organized way to review, prioritize, and update those reports.

Our project, CivicShield, is a web-based **Crime Reporting and Case Tracking System**. Citizens submit incident reports and follow their progress. Police officers review reports, search and filter them, assign cases, and update their status. Administrators manage users and see statistics. An AI Reporting Assistant helps citizens describe an incident in a short conversation and turns it into a structured report draft that the citizen reviews and confirms before submitting. Optional AI triage can also suggest a priority and summary to officers.

**Important:** This is an academic prototype. It is not an official police reporting channel and does not replace emergency services. We use only fictional records during development, testing, and the demonstration.

## 2. Problem Statement

- **Citizens** may find it hard to report an incident clearly and have no simple way to learn what happened after reporting.
- **Officers** may receive reports in an unorganized way, which makes it hard to see which incidents need attention first and to track investigation progress.
- **Administrators** have no single place to see how many reports are pending, under investigation, or resolved, or which incident types and locations appear most often.

The result is delays, repeated follow-up questions, and poor visibility of progress. A single, centralized platform solves these problems for one focused workflow: **report, review, investigate, track**.

## 3. Project Objectives

1. Allow citizens to register, log in, and submit incident reports with validated information, either through a form or with the help of an AI Reporting Assistant that asks follow-up questions.
2. Allow citizens to track the status and history of their own reports.
3. Allow officers to search, filter, review, and update reports without reloading the page.
4. Allow administrators to manage accounts, assign cases, and view statistics.
5. Keep all data secure using password hashing, role-based access, and prepared statements.
6. Integrate external web services from PHP (an AI service for the Reporting Assistant, and geocoding), each with a fallback when it fails.
7. Deliver a working, responsive, accessible prototype with clear documentation.

## 4. Proposed Solution

A web application built with **HTML, CSS, JavaScript, PHP, and MySQL (PDO)**.

The system runs in **Docker** containers (PHP with Apache, MySQL, and phpMyAdmin) so every team member has the same environment and can start it with one command. A **GitHub Actions CI/CD pipeline** checks every pull request for errors before it is merged.

**End-to-end workflow:**

1. A citizen registers and logs in.
2. The citizen submits an incident report. JavaScript validates the form, then PHP validates and saves it. The system generates a reference number such as `CR-2026-0001`.
3. An officer logs in and sees the report on the dashboard.
4. The officer searches and filters reports (asynchronous request to PHP).
5. The officer changes the status or adds an investigation note (asynchronous request to PHP).
6. The citizen opens their account and sees the updated status and timeline.

**AI Reporting Assistant (main AI feature, with fallback):** The citizen opens a chat and describes what happened in their own words (for example, "Someone stole my phone yesterday near Bole"). The assistant understands the message, asks one follow-up question at a time for missing details (location, date, time, what was taken), and then prepares a structured draft report with a suggested category. The citizen reviews and can edit the draft, then presses Confirm. Only then does PHP validate and save the report. AI suggestions are not verified facts, and the assistant shows an emergency notice (official emergency services) if the citizen describes danger happening now. If the AI service fails, the citizen can use the normal report form. Optional AI triage can also suggest a priority and summary to officers, who always make the final decision.

## 5. Target Users

| User | Description | Main tasks |
| --- | --- | --- |
| Citizen (registered user) | A community member who wants to report an incident | Register, log in, submit report, view own reports, track status |
| Police Officer | Staff who handle incoming reports | Log in, view and search reports, review details, update status, add notes |
| Administrator | System manager | Register officers, manage accounts and incident types, assign cases, view statistics |

A visitor (guest) can see the home page and the registration and login pages only.

## 6. Main Features

| Feature | Description |
| --- | --- |
| Authentication and roles | Registration, login, logout, role-based page protection |
| Crime reporting | Form with incident type, location, date, description; client and server validation |
| Reference numbers | Readable report IDs such as CR-2026-0001 |
| Report tracking | Citizens see current status and a timeline of updates |
| Report management | Officers review reports, change status, add notes |
| Live search and filtering (async) | Search by keyword, type, location, status without page reload |
| Asynchronous status updates (async) | Status changes saved through PHP and shown immediately |
| Case assignment | Admin assigns a report to an officer |
| Dashboard and statistics | Counts by status, type, and location (Chart.js) |
| Location service | Geocoding of the location through OpenStreetMap Nominatim, with text fallback |
| AI Reporting Assistant (main AI feature) | Chat that asks follow-up questions, builds a structured report draft, and lets the citizen confirm before saving; the normal form is the fallback |
| AI triage (optional) | Suggested priority and short summary for officers, validated by the server, with keyword-rule fallback |

## 7. Project Scope

**In scope**

- Three roles: Citizen, Officer, Administrator.
- One complete workflow from report submission to resolution.
- Six database tables with full CRUD through PDO.
- At least two asynchronous features and one external API with fallback.
- Responsive design for desktop, tablet, and mobile; Docker setup and a GitHub Actions CI pipeline.
- README, SQL seed file with fictional data, project report, and presentation.

**Out of scope**

- Real police data or connection to real police systems.
- Emergency dispatch, real-time officer GPS tracking, facial recognition, or crime prediction.
- Payments, mobile apps, complex messaging systems, and deployment to a public server (the demo runs locally in Docker).
- Voice reporting and file uploads (only if time remains after the core is complete). The assistant works in English first; Amharic support is a bonus if testing shows good quality.

**Known limitations (to mention in the presentation)**

- Prototype only, fictional data.
- AI suggestions are not verified facts and can be wrong, so the citizen must review and confirm every AI-prepared report. The assistant needs an internet connection and an API key during the demo.
- Geocoding is approximate and depends on an external service.

## 8. Expected Outcomes

- A working, demonstrable web application that meets the SWEN381 requirements.
- Citizens can report and track incidents; officers can manage reports efficiently.
- Data persists across sessions and is protected by role-based access.
- Complete documentation: proposal, SRS, architecture document, team guidelines, README, and final report. The system starts with one Docker command, and the CI pipeline keeps broken code out of the shared branches.
- Every team member understands and can explain the part of the system they built.
