#!/usr/bin/env bash
# CivicShield: create labels, milestones, issues (assigned to members) and add them to the GitHub Project backlog.
#
# Before you run it:
#   1. Install the GitHub CLI: https://cli.github.com
#   2. gh auth login
#   3. gh auth refresh -s project      (needed to add issues to a GitHub Project)
#   4. Fill in the SECTION 1 variables below.
#   5. Test first:  DRY_RUN=1 ./create-github-issues.sh
#   6. Run once:    ./create-github-issues.sh      (running it twice creates duplicate issues)
set -uo pipefail

############################ SECTION 1: FILL IN ############################
REPO="amoori01/CivicShield"
OWNER="amoori01"          # owner of the GitHub Project (your user or the organization)
PROJECT_NUMBER="7"         # the number at the end of the project URL: .../projects/<number>

# GitHub usernames (not display names). For two people on one member slot, separate with a comma.
USER_M1="amoori01"   # Omer      (Member 1: authentication, project lead)
USER_M2="hanania16"   # Hanania   (Member 2: database, citizen reporting, AI chat page)
USER_M3="yeabsira377"   # Yeabsira  (Member 3: officer dashboard, async features)
USER_M4="marthahab"   # Marti     (Member 4: admin, statistics, geocoding, AI service) - add a second username with a comma if Omer shares this slot
USER_M5="fyorina21"   # Fyori     (Member 5: shared UI, accessibility, testing, CI)

# Optional: put every new item in the Backlog column (and finished work in Done).
# Get the ids with:  gh project list --owner "$OWNER"   then   gh project field-list <number> --owner "$OWNER" --format json
PROJECT_ID="PVT_kwHOBmAVPc4BvrtY"             # project node id, starts with PVT_
STATUS_FIELD_ID="PVTSSF_lAHOBmAVPc4BvrtYzhtq_U4"        # id of the Status field, starts with PVTSSF_
BACKLOG_OPTION_ID="f75ad846"      # id of the Backlog option of the Status field
DONE_OPTION_ID="98236657"         # id of the Done option of the Status field

CLOSE_DONE="yes"          # close the issues for work that already exists in main
DRY_RUN="${DRY_RUN:-}"    # DRY_RUN=1 prints what would be created and changes nothing
############################################################################

need() { command -v "$1" >/dev/null 2>&1 || { echo "Missing tool: $1"; exit 1; }; }
need gh
if [ -z "$DRY_RUN" ]; then
  gh auth status >/dev/null 2>&1 || { echo "Run: gh auth login"; exit 1; }
fi
for v in USER_M1 USER_M2 USER_M3 USER_M4 USER_M5; do
  [ -n "${!v}" ] || { echo "Fill in $v (SECTION 1)"; exit 1; }
done
[ -n "$PROJECT_NUMBER" ] || { echo "Fill in PROJECT_NUMBER (SECTION 1)"; exit 1; }

P1M="Phase 1: Setup"
P2M="Phase 2: Core features"
P3M="Phase 3: Async and external services"
P4M="Phase 4: Extras"
P5M="Phase 5: Polish and testing"
P6M="Phase 6: Submission"

create_labels() {
  while IFS='|' read -r name color desc; do
    [ -n "$name" ] || continue
    if [ -n "$DRY_RUN" ]; then echo "label: $name"; else
      gh label create "$name" --color "$color" --description "$desc" --repo "$REPO" --force >/dev/null 2>&1 || echo "label failed: $name"
    fi
  done <<'EOF'
feature|0D9488|New feature
bug|B91C1C|Something is broken
chore|64748B|Setup and maintenance
docs|142B4A|Documentation
test|15803D|Testing
design|B45309|Design work
frontend|0D9488|HTML, CSS, JavaScript
backend|142B4A|PHP and API
database|334155|MySQL
ai|0F766E|AI Reporting Assistant
security|B91C1C|Security
devops|64748B|Docker and CI/CD
P1|B91C1C|Must have
P2|B45309|Should have
P3|64748B|Optional
m1|E2E8F0|Member 1
m2|E2E8F0|Member 2
m3|E2E8F0|Member 3
m4|E2E8F0|Member 4
m5|E2E8F0|Member 5
all|E2E8F0|Whole team
EOF
}

create_milestones() {
  local t d
  while IFS='|' read -r t d; do
    [ -n "$t" ] || continue
    if [ -n "$DRY_RUN" ]; then echo "milestone: $t"; else
      gh api -X POST "repos/$REPO/milestones" -f title="$t" -f description="$d" >/dev/null 2>&1 || echo "milestone exists or failed: $t"
    fi
  done <<EOF
$P1M|Repository, Docker, database, shared helpers, design tokens
$P2M|Authentication, citizen reporting, officer and admin basics
$P3M|Live search, async status update, geocoding, AI Reporting Assistant, statistics
$P4M|Optional extras, only if Phases 1 to 3 are stable
$P5M|End-to-end tests, security review, responsive and accessibility pass
$P6M|Report, README, slides, demo, release
EOF
}

# issue ID TITLE LABELS MILESTONE OWNERS REQUIREMENTS DONE_WHEN [done]
issue() {
  local id="$1" title="$2" labels="$3" milestone="$4" owners="$5" reqs="$6" done_when="$7" state="${8:-open}"
  local existing
  existing=$(gh issue list --repo "$REPO" --state all --limit 100 --json title --jq '.[].title') || {
    echo "Could not check existing issues for $id. Skipping."
    return 1
  }

  if grep -Fxq -- "$title" <<< "$existing"; then
    echo "SKIPPED: $id already exists"
    return 0
  fi
  local assignees="" owner_labels="" code a
  local -a codes
  IFS=',' read -ra codes <<< "$owners"
  for code in "${codes[@]}"; do
    case "$code" in
      M1) a="$USER_M1" ;;
      M2) a="$USER_M2" ;;
      M3) a="$USER_M3" ;;
      M4) a="$USER_M4" ;;
      M5) a="$USER_M5" ;;
      ALL) a="$USER_M1,$USER_M2,$USER_M3,$USER_M4,$USER_M5" ;;
      *) a="" ;;
    esac
    assignees="${assignees:+$assignees,}$a"
    owner_labels="${owner_labels:+$owner_labels,}$(echo "$code" | tr 'A-Z' 'a-z')"
  done

  local body
  body="Backlog ID: ${id}
Requirement IDs: ${reqs}
Milestone: ${milestone}
Owner: ${owners}
Docs: see the documents in the docs folder (SRS, Architecture, Database Design, UI/UX Design)

What to build:
${title}

Done when:
- [ ] ${done_when}
- [ ] Works in Docker with seed data
- [ ] Client and server validation (if it has a form)
- [ ] Role and login checks on the server (if it has an endpoint)
- [ ] No PHP warnings or console errors
- [ ] Tested by another member
- [ ] Pull request approved and CI is green"

  if [ -n "$DRY_RUN" ]; then
    echo "[$id] $title | $milestone | assignees: $assignees | $state"
    return
  fi

  local url
  url=$(gh issue create --repo "$REPO" --title "$title" --body "$body" \
        --label "$labels,$owner_labels" --milestone "$milestone" --assignee "$assignees") \
        || { echo "FAILED: $id $title"; return; }
  echo "$id $url"

  local item option
  item=$(gh project item-add "$PROJECT_NUMBER" --owner "$OWNER" --url "$url" --format json --jq '.id' 2>/dev/null) \
        || { echo "  could not add $id to the project"; item=""; }
  if [ -n "$item" ] && [ -n "$PROJECT_ID" ] && [ -n "$STATUS_FIELD_ID" ] && [ -n "$BACKLOG_OPTION_ID" ]; then
    option="$BACKLOG_OPTION_ID"
    if [ "$state" = "done" ] && [ -n "$DONE_OPTION_ID" ]; then option="$DONE_OPTION_ID"; fi
    gh project item-edit --id "$item" --project-id "$PROJECT_ID" --field-id "$STATUS_FIELD_ID" \
      --single-select-option-id "$option" >/dev/null 2>&1 || echo "  could not set the status of $id"
  fi

  if [ "$state" = "done" ] && [ "$CLOSE_DONE" = "yes" ]; then
    gh issue close "$url" --repo "$REPO" --comment "Already implemented in main (see README). Closed for the record." >/dev/null 2>&1
  fi
  sleep 1
}

create_labels
create_milestones

############################ PHASE 1: SETUP ############################
issue B-01 'chore(repo): confirm develop branch and branch protection on main and develop' 'chore,devops,P1' "$P1M" M1 '-' 'main and develop are protected; a pull request needs 1 approval and a green CI'
issue B-02 'chore(repo): folder structure, .gitignore, config.example.php' 'chore,P1' "$P1M" M1 'NFR-12' 'Everyone can clone and see the agreed structure; no secrets are tracked' done
issue B-03 'chore(docker): Dockerfile, docker-compose.yml, .env.example' 'devops,P1' "$P1M" M1 'NFR-15' 'docker compose up starts web, database, and phpMyAdmin on every team computer' done
issue B-04 'feat(db): align crime_reporting.sql with document 05 (six tables, constraints, indexes, seed data)' 'database,P1' "$P1M" M2 'NFR-13' 'Tables match document 05; seed data loads automatically; test accounts exist for the 3 roles'
issue B-05 'feat(core): verify and finish PDO connection, JSON response helper, and validator helper' 'backend,P1' "$P1M" M1 'NFR-02, NFR-12' 'All endpoints use the helpers and return correct HTTP status codes'
issue B-06 'feat(auth): auth middleware (login and role) and CSRF helper' 'backend,security,P1' "$P1M" M1 'NFR-04, NFR-05' 'A protected endpoint returns 401 or 403 correctly' done
issue B-07 'design: Figma frames and components using the CivicShield design system' 'design,P1' "$P1M" M5 'NFR-06, NFR-07' 'Approved frames for citizen, officer, admin, and AI chat on desktop, tablet, and mobile'
issue B-08 'feat(ui): design-tokens.css, base.css, shared style.css layout' 'frontend,P1' "$P1M" M5 'NFR-08' 'Tokens match the design system; every page can reuse the layout'
issue B-09 'feat(ui): api.js and ui.js shared helpers' 'frontend,P1' "$P1M" M5 'NFR-12' 'One fetch helper handles JSON, errors, and CSRF; all JS files use it'
issue B-10 'chore(ci): GitHub Actions (PHP lint, JS check, secrets check, Docker build, smoke test)' 'devops,P1' "$P1M" M5 'NFR-16' 'CI runs on every pull request and blocks a red one' done
issue B-12 'docs(readme): setup steps with Docker' 'docs,P2' "$P1M" M1 '-' 'A new member runs the project in about 15 minutes' done

############################ PHASE 2: CORE FEATURES ############################
issue B-13 'feat(auth): registration API and page with JS and PHP validation' 'feature,P1' "$P2M" M1 'FR-01, FR-02, FR-07' 'Duplicate email and weak password are rejected; password is hashed' done
issue B-14 'feat(auth): login, logout, session regeneration, redirect by role' 'feature,security,P1' "$P2M" M1 'FR-03, FR-04' 'Each role lands on its own page; wrong login shows a generic error' done
issue B-15 'feat(admin): create, edit, and deactivate officer accounts (API and screen)' 'feature,P1' "$P2M" M4 'FR-05, FR-20' 'Admin manages officers; deactivated users cannot log in' done
issue B-16 'feat(reports): report form page with client validation and the emergency notice' 'feature,frontend,P1' "$P2M" M2 'FR-06, FR-07, FR-12' 'Invalid input shows text errors; emergency notice is visible'
issue B-17 'feat(reports): POST /api/reports.php with server validation and a transaction' 'feature,backend,P1' "$P2M" M2 'FR-06, FR-07, FR-18' 'Report and first history row are saved together; invalid data returns 422'
issue B-18 'feat(reports): reference number generation CR-YYYY-NNNN' 'feature,backend,P1' "$P2M" M2 'FR-08' 'Every report gets a unique readable number'
issue B-19 'feat(reports): my reports list (citizen sees own reports only)' 'feature,P1' "$P2M" M2 'FR-09' 'Another citizen report returns 403'
issue B-20 'feat(reports): report details page with status timeline' 'feature,frontend,P1' "$P2M" M2 'FR-10' 'Timeline shows each status change and note'
issue B-21 'feat(reports): edit and delete own Pending report (PUT, DELETE)' 'feature,P2' "$P2M" M2 'FR-11' 'Only Pending reports can be changed or deleted'
issue B-22 'feat(officer): dashboard page and GET /api/reports.php (role-scoped)' 'feature,P1' "$P2M" M3 'FR-13' 'Officer sees all reports sorted by priority and date'
issue B-23 'feat(officer): report details drawer' 'feature,frontend,P1' "$P2M" M3 'FR-15' 'Drawer shows details, timeline, notes, and status control'
issue B-24 'feat(officer): PATCH /api/report-status.php with transition rules and history in one transaction' 'feature,backend,P1' "$P2M" M3 'FR-16, FR-18, FR-19' 'Invalid transition returns 422; every change creates a history row'
issue B-25 'feat(officer): add investigation notes' 'feature,P1' "$P2M" M3 'FR-17' 'Empty note is rejected; note appears in the timeline'
issue B-26 'feat(admin): incident types CRUD' 'feature,P1' "$P2M" M4 'FR-22' 'A type that is in use cannot be deleted'
issue B-27 'feat(admin): assign and reassign a report to an officer' 'feature,P1' "$P2M" M4 'FR-21' 'One officer per report; inactive officers cannot be selected'

############################ PHASE 3: ASYNC, EXTERNAL SERVICES, AI ############################
issue B-28 'feat(officer): live search and filters (debounced fetch, empty state)' 'feature,frontend,P1' "$P3M" M3 'FR-14' 'Results update without reload; the network request is visible in the demo (async feature 1)'
issue B-29 'feat(officer): async status update with immediate UI change, toast, and error state' 'feature,frontend,P1' "$P3M" M3 'FR-16' 'Row and timeline change without reload (async feature 2)'
issue B-30 'feat(geo): Nominatim geocoding service with timeout, User-Agent, and fallback' 'feature,backend,P1' "$P3M" M4 'FR-24, FR-25' 'Report is saved even when the service fails'
issue B-31 'feat(ai): services/ai.php with prompt file, live and mock modes, JSON validation, timeout' 'feature,ai,P1' "$P3M" M4 'FR-33, NFR-17, NFR-18' 'Invalid AI output is discarded; mock mode works without a key'
issue B-32 'feat(ai): POST /api/ai-chat.php (limits, role check, CSRF, reply, draft, missing, ready, emergency)' 'feature,ai,backend,P1' "$P3M" M4 'FR-30 to FR-33, FR-37' 'Matches the API contract in document 03, section 12'
issue B-33 'feat(ai): chat page UI with messages, typing indicator, and aria-live' 'feature,ai,frontend,P1' "$P3M" M2 'FR-30, FR-31, FR-32' 'Works on mobile and desktop and by keyboard'
issue B-34 'feat(ai): draft review panel, editable fields, Confirm sends to POST /api/reports.php with ai_assisted' 'feature,ai,P1' "$P3M" M2 'FR-34, FR-35, FR-36, FR-39' 'Nothing is saved before Confirm; the notice about AI suggestions is shown'
issue B-35 'feat(ai): emergency state and AI-failed state with fallback to the normal form' 'feature,ai,P1' "$P3M" M2,M4 'FR-37, FR-38' 'Collected details are kept when the normal form opens'
issue B-36 'test(ai): fictional test messages in docs/ai-test-messages.md and mock script for CI' 'test,ai,P1' "$P3M" M4,M5 'NFR-18' 'Theft, robbery, vandalism, missing details, emergency, off-topic, injection attempt, long message, Amharic message'
issue B-37 'feat(admin): statistics API and Chart.js dashboard (by status, type, location)' 'feature,P1' "$P3M" M4 'FR-23' 'Charts load; an empty state is shown when there is no data'
issue B-38 'feat(admin): statistic comparing AI-assisted and normal-form reports' 'feature,P2' "$P3M" M4 'FR-39' 'Chart uses the ai_assisted column'

############################ PHASE 4: EXTRAS (OPTIONAL) ############################
issue B-39 'feat(ai): officer AI triage (priority and summary) with keyword fallback' 'feature,ai,P3' "$P4M" M4 'FR-26, FR-27, FR-28' 'Officer confirms every suggestion'
issue B-40 'feat(notifications): table, polling with setInterval, bell UI' 'feature,P3' "$P4M" M2,M3 'FR-29' 'Citizen sees a notification after a status change'
issue B-41 'feat(ai): Amharic support after testing real sentences' 'feature,ai,P3' "$P4M" M4 'FR-40' 'Kept only if the results are good'
issue B-42 'feat(map): Leaflet map of reported incidents' 'feature,P3' "$P4M" M4,M5 '-' 'Reports with coordinates appear on the map'
issue B-43 'feat(ai): voice input with the browser speech recognition' 'feature,ai,P3' "$P4M" M2 '-' 'Typing stays the main option'

############################ PHASE 5: POLISH AND TESTING ############################
issue B-44 'test(e2e): full workflow with seed data (citizen reports, officer updates, citizen tracks)' 'test,P1' "$P5M" M5 '-' 'The workflow passes three times in a row'
issue B-45 'test(validation): one valid and one invalid submission on every form (client and server)' 'test,P1' "$P5M" M2,M5 'FR-07' 'Each form shows clear errors and saves nothing when invalid'
issue B-46 'security(review): prepared statements, output escaping, role checks, CSRF, secrets, prompt-injection tests' 'security,P1' "$P5M" M1 'NFR-01 to NFR-05, NFR-17' 'Checklist signed off by two members'
issue B-47 'style(responsive): check every page on desktop, tablet, and mobile' 'frontend,P1' "$P5M" M5 'NFR-08' 'No sideways page scrolling and no broken layout'
issue B-48 'a11y: labels, keyboard use, contrast, focus ring, status text' 'frontend,P1' "$P5M" M5 'NFR-06, NFR-07' 'Contrast ratios checked; every control is reachable by keyboard'
issue B-49 'fix(quality): zero PHP warnings, broken links, and console errors in demo flows' 'bug,P1' "$P5M" ALL 'NFR-10' 'Clean run of the full demo'
issue B-50 'data(seed): final fictional seed data and test accounts in the README' 'database,docs,P1' "$P5M" M2,M1 'NFR-13' 'Each role has a working test login'
issue B-51 'chore(release): workflow that packages a release zip when main is tagged' 'devops,P2' "$P5M" M5 'NFR-16' 'Tag v1.0 creates a zip with source and SQL' done

############################ PHASE 6: SUBMISSION ############################
issue B-52 'docs(report): project report of 4 to 6 pages (each member writes their module)' 'docs,P1' "$P6M" ALL '-' 'Screenshots and references added; every part is clear'
issue B-53 'docs(readme): final README with setup, configuration, test users, and known limitations' 'docs,P1' "$P6M" M1 '-' 'A stranger can run the project from the README'
issue B-54 'docs(slides): presentation slides' 'docs,P1' "$P6M" M5 '-' 'Covers problem, architecture, user flows, and the async endpoints'
issue B-55 'demo(script): demo script and checklist' 'docs,P1' "$P6M" M5 '-' 'Shows persistence, role protection, valid and invalid form, responsive layout, 2 async features, 1 decision, 1 limitation'
issue B-56 'demo(backup): record a backup video and rehearse twice' 'chore,P1' "$P6M" ALL '-' 'The video plays; every member can explain their code'
issue B-57 'chore(release): tag v1.0 and package the project' 'chore,P1' "$P6M" M1 '-' 'Release zip contains code, SQL, and README'

echo "Finished. Open https://github.com/$REPO/issues to check the issues."
