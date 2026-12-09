# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

HTML, CSS, JavaScript modules, PHP, and MySQL, using the existing project scaffold.

## Users

- Residents reporting incidents and following their own case progress.
- Police officers reviewing reports, searching cases, recording notes, and updating statuses.
- Administrators managing accounts, incident types, assignments, and operational summaries.

## Product Purpose

CivicShield is a community crime reporting and case tracking service for Addis Ababa. It helps residents submit incident reports and follow their progress, while police staff organize and manage cases.

## Positioning

The service combines citizen reporting and case progress tracking with an assistant that helps residents prepare a structured report draft for their review.

## Operating Context

Residents use the service to submit reports, review their status and history, and contact police in an emergency. Officers manage reports through a searchable work queue. Administrators oversee accounts, assignments, incident types, and statistics.

## Capabilities and Constraints

- Three roles: Citizen, Officer, and Administrator.
- The AI assistant prepares an editable draft; a citizen confirms before submission.
- Status changes and investigation notes are recorded in report history.
- Addis Ababa Police Commission emergency number shown in the UI: 991.
- The current application scaffold does not yet implement the PHP API workflows.

## Brand Commitments

- Use the CivicShield name and a calm, authoritative, citizen-friendly voice.
- The UI brief pins midnight navy `#142B4A`, guidance teal `#0D9488`, alabaster `#F8FAFC`, white `#FFFFFF`, slate text `#334155`, and divider `#E2E8F0`.
- Use Inter, clear task hierarchy, restrained surfaces, and explicit accessible status labels.

## Evidence on Hand

- Project proposal, software requirements, architecture, team guidelines, and database design are in `docs/`.
- No production service integration, operational data, or official deployment evidence is present in this repository.

## Product Principles

- Make reporting and tracking understandable at every step.
- Preserve citizen review and confirmation of AI-prepared content.
- Make case status and next actions clear in text and visuals.
- Protect access according to the user's role.

## Accessibility & Inclusion

- All controls have labels and keyboard-visible focus.
- Status meaning is never conveyed by color alone.
- Interfaces adapt to mobile and desktop layouts.
