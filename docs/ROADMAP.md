# Roadmap

The shared status page. Requirements live in [`REQUIREMENTS.md`](REQUIREMENTS.md);
the exact place to resume is in [`HANDOFF.md`](HANDOFF.md). Log decisions at
the bottom with a date.

## In progress

| What | Where | Status |
| --- | --- | --- |
| Shift HQ, Vacations and Boards: Swedish, the shared look and the planning motion (Next item 3) | PR #8 (Features thread), branch `claude/naab14-shift-management-qmu4s9` | Built and checked in a browser; lint, tests and build pass. **Not merged, so not on production yet** |
| Workforce planning build (brief of 2026-11-09, corrections of 2026-11-10) | PR #6, merged; docs follow-up PR #7, merged 2026-11-15 | **Live on production** (code from commit `b472699`; `main` is at `7731f71`). Google sign-in is active, the owner's Google address is the admin, and **the owner signed in on production and confirmed it works (2026-11-15)** |
| **Upgrade brief 2026-12-06** (11 requirements below) | Thread "Upgrade Master shift-planning app", branch `claude/project-thread-kdj8el` | PR #11 merged and live 2026-12-06 (tracker, backup, 1 January guard). Now: shift filter/search (item 2) on a new PR; one-leave-record proposal and unlinked-operator review in `docs/UPGRADE-2026-12.md` §5a–5b. Scope (owner, 2026-12-06): web and mobile browser only; iOS app and OB out for now |
| Design foundation (PR #4), Strategy docs (PR #5) | Included in PR #6 | Their commits are part of PR #6; the two PRs were left untouched |

## Upgrade brief 2026-12-06

The single tracker for the owner's brief of 2026-12-06. Background, the
audit and the navigation proposal: [`UPGRADE-2026-12.md`](UPGRADE-2026-12.md).
Order: A (read-only calendar and navigation) → B (only after the backup is
restored and verified) → C. The old flow stays available until the new one
passes its tests. "Verified" means checked in Claude's local run on made-up
data unless it says production.

| # | Requirement | Status (2026-12-06) | Source today | Change needed | Acceptance test | Depends on |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Cross-year calendar; day/week zoom; pick one day while zoomed out | **1 January guard built on PR #11, not live** (`tools/vacation/planYear.js`: blocks without a year count as 2026; new blocks save their year; Vacations has a year switch). Verified locally with the clock at 5 Jan 2027: before the fix a 2026 block showed as away on the Dashboard, after it only the 2027 block does; desktop and phone; existing blocks unchanged. **Must be merged and deployed before 2027-01-01.** Before that: Schedule crosses years (verified: 30 Nov–3 Jan 2027). Vacations has no year (weeks 1–52) and the Schedule reads its leave as the *current* year, so all 2026 leave moves to 2027 on 1 January | `main` | Code guard now (year-less blocks read as 2026); then store a year on leave (with item 7); click a day header to select it in week zoom | Step Dec 2026 → Jan 2027 in Shifts and Vacation views on desktop and phone; with the clock set to 2027-01-02, 2026 leave stays in 2026; 5 Jan 2027 selectable | Guard: none. Year on leave: backup |
| 2 | Filter by shift first; search by shift or certification | **Built on the Preview, not live** (2026-12-06): shift chips first in Schedule's filters (they look at today, or the first day shown, because rotating teams work every shift over a few weeks), one search box over names, shift names/codes, competencies and certificates, remembered per browser; only the picked shifts' coverage rows show. Verified in Chromium on desktop and phone with the demo plant: Night 40 → 12 people, "serial" → 19 (= Serialization-qualified), both kept after reload, Clear filters → 40 | `claude/shift-filter-179656167729663` | Logic in `workforce/logic/find.js` (tested) | "Night" shows only night rows; "serial" lists Serialization-qualified people; filters remembered | — |
| 3 | Group by shift or group; configure each shift independently | **Built (PR open).** Schedule has a Group by switch (Team or Shift); by shift uses the same focus day as the shift chips, with an Off group. Each shift edits on its own in Setup (checked: renaming Evening changed only Evening) | `claude/group-by-shift` | Group-by switch (team or shift); check each shift's name, times and colour edit on its own | Switch grouping, reload, same grouping; editing Evening changes nothing on Day | 10 |
| 4 | Staffing pinned while scrolling, not covering controls on phone | **Built (PR open).** Staffing strip under the toolbar for the focus day: per shift, possible of scheduled and the first short qualification; collapsible (starts collapsed on phones); on phones it replaces the bottom coverage rows. Checked: strip stays put after scrolling 40 rows, no button covered, desktop and phone | `claude/pinned-staffing` | Pinned strip for the selected day under the toolbar, collapsible on phone | Scroll 40 rows on desktop and phone: strip stays, no button covered | 7 (same numbers) |
| 5 | Edit one vacation date in Day view without changing other dates | **Built (PR open).** In Vacations' day zoom, a leave day has "Remove this day only"; the other days stay as they were. Works on old week blocks (the day is marked removed and leaves Schedule's coverage) and on the shared leave record (that day's entry is deleted). Checked in the browser: 15 Apr removed from a 3-week block, other days unchanged after reload; shared record 5–9 Jan → 6 Jan gone, 4 days left | `claude/leave-block` | In Schedule's Vacation view, change or remove one date | Edit 5 Jan in a 4–8 Jan block: the other 4 days unchanged after reload | Backup; one leave record |
| 6 | Remove identified template placeholders from plan and coverage; never a real person | **Built (PR open), not run on production.** An unlinked row has a "Placeholder, not a real person" tick (an unlinked row alone may be a real person not linked yet). Vacations' operator panel (+ Add) then shows "Remove placeholders (n)": only ticked rows that still have no People profile, listed by name in the confirm, removed with their blocks, Undo restores. Checked locally: no button before ticking; 2 ticked → only those 2 removed (58 → 56), Undo → 58. Running it on production waits for the owner | `claude/leave-block` | Mark placeholders by id; "Remove placeholder" only on marked rows; owner confirms the list | Removed rows leave plan and coverage; the action never appears on a real profile; undo works | Backup; owner confirms list |
| 7 | Confirmed leave in Schedule; preview never saves; Today = Schedule; qualification gaps per line | **Built (PR open), shared record still off on production.** Today (Dashboard) and Schedule use the same calculation (`computeCoverage`, same absences). Every short line on Today and in Needs attention links to that day, shift and line in Schedule (`#/schedule/day/<date>/<shift>/<line>`), which opens the day with that line outlined. Checked desktop and phone: link opened 15 Apr, Day, Inspection 10 of 20, in view; reload does not reopen it | `claude/leave-block`; demo in `docs/demo/` | One leave record with dates; Vacation view in Schedule; qualification gap shown even with enough people; links to day, shift and line; Today uses the same calculation | Preview → Cancel → reload: saved plan unchanged; Confirm → reload: saved; Today and Schedule totals equal for the same date and shift; existing leave count unchanged after migration | 1, backup, owner decision on leave record |
| 8 | Signed-in shift manager not findable; permission-aware search and pickers | **Built (block C PR).** Cause: only operators could be linked to a profile, and the admin account never could, so a manager signed in without a People profile. Access now links every account (admin included) to a profile; People shows an unlinked banner; the Boards picker searches People (a team lead: own teams) | `claude/project-thread-kdj8el` | — | Invite a manager with a profile: /api/me carries personId; Boards picker finds them by name; a team lead's picker lists only own teams | — |
| 9 | Profile pictures and a built-in avatar set, manual or random | **Built (block C PR).** Photo upload already existed; added 16 built-in avatars drawn in code (`person.avatarSet`), Random, Use initials | `claude/project-thread-kdj8el` | — | Pick, randomise, reload: same avatar in People and Attendance | Uploads to file storage still need a storage decision |
| 10 | Team names configurable everywhere; no hard-coded colours or numbers | **Built, labels only (owner's choice 2026-12-20).** Vacations shows each linked person's planning team, and groups are named after their teams ("Group 1/2" when nobody is linked). Saved `shift` S1/S2 and coverage maths unchanged | team-labels PR | Full planning model (`claude/vacations-planning-model`) only after the production leave move | Split calendar: no S1/S2 shown; tests cover labels | Full model: production leave move |
| 11 | Attendance: Enter moves to the next person; OB kept separate | **Built (block C PR).** After Present/Sick or saving a form, focus moves to the next person; Enter or ↓ moves on, ↑ goes back. OB untouched | `claude/project-thread-kdj8el` | — | Verified desktop + phone in the browser | OB: owner's rules (`UPGRADE-2026-12.md` §8) |

Cross-cutting: backup and restore test (`UPGRADE-2026-12.md` §3) before any
item marked "Backup"; navigation per §4 of that file; Impeccable init,
critique and audit in a new Claude Code session (§7).

## Status by requirement

"Built" means it works in the app and was driven in a real browser. The
planning screens were also checked on the Vercel preview with real sign-in
tokens. Google sign-in is switched on, and **the owner has signed in on
production with their own Google account and confirmed it works
(2026-11-15)**. Claude has not seen the signed-in production screens itself.

Rows that mention PR #8 describe work that is built on that branch and
reaches production when the PR is merged.

| Area | Built | Not built yet |
| --- | --- | --- |
| **Calendar and patterns** (C1–C8) | People-by-date grid and month calendar with a legend; smooth zoom; Today/Week/Month; view, filters, zoom and scroll remembered; repeating patterns per team or person; change one day or from a date onward with history kept; each process runs its own shifts; team moves with optional manager confirmation; overnight shifts, Swedish time, DST-correct hours, ISO week 53 | An hour-by-hour day grid (the day panel has a timeline strip); public holidays marked in the schedule; shift time overrides in the UI |
| **Coverage** (K1–K9) | Matched stretch by stretch through the shift, so requirement **time windows**, **part-day absences with known times** and **booked training time** are handled; one person never fills two positions at once but can cover two that follow each other; shared roles; flexible tasks fit into free time or show as competing demands; trainees only next to a supervisor; certificates judged on the planned date; templates and day/week adjustments; the day panel shows **Qualified → Available → Possible** as three numbers; leave planning with gaps and replacements; skill gaps count demand at the same time | **Digital line assignments** (optional toggle). A part-day absence given only as hours (no times) can't be placed: the person still counts and is flagged. The trainee step does not steer a trainer toward the process that needs supervising |
| **Attendance and reports** (A1–A6) | Day register; configurable reasons; partial days by hours or times; comment-only entries flagged, never given a duration; month review; **receipt-style summaries on screen**, per person and as a Receipts view for the team; grouping by employment; no locking; change log with old and new values; OB from configurable rules with priority, holidays and a CSV preview | **OB rules are not configured**: the owner supplies them later. Until then every OB figure reads "OB rules not configured", never zero. Breaks are not deducted from OB. No printing (removed on request) |
| **Profiles** (P1–P5) | One profile per operator; **Vacations operators are linked to profiles by id**, names follow the profile, nothing is matched by name; employment filter, grouping and marker; nickname use per view; CSV/paste import with preview | Vacations still keeps its own S1/S2 and process list for its week view. Older Vacations operators stay "unlinked" until linked by hand |
| **Training** (T1–T3) | Thin spots per team and competency with correct concurrent demand; planned training with trainer, period, progress; optional time off the line that takes trainee and trainer out of coverage; expiring certificates | Training does not appear as its own block in the schedule grid |
| **Events and existing tools** (E1–E3) | Weekly/monthly activities on the dashboard, calendar and day panel, never affecting staffing; dashboard planning cards; Shift HQ, Vacations and Boards working. In PR #8: deletes in Shift HQ can be undone, kanban cards can be moved from a menu (phones, keyboard), refused board changes are reported, and the app's own dialog replaces browser pop-ups | Turning a shift task into a board item; a weekly review across all tools |
| **Design and interaction** (D1–D6) | Three themes; **motion throughout**: panels slide in and out (from the bottom on phones), sections open by height, views rise in, dragged shifts lift and glide to their place, changed cells pulse (also after Undo or a colleague's edit), hover and press states, toasts slide out; all instant with reduced motion; drag with mouse and long-press; Undo/Redo that never overwrites a colleague; keyboard and changeable shortcuts | A fourth "cartoon/pop" theme; theme saved per user on the server; no formal accessibility audit. **In PR #8, not merged yet:** Shift HQ, Vacations and Boards use the shared header, controls, side panel and dialogs, and the same motion (views rise in, menus pop, groups open by height, cards lift, dragged items fade back while the target lights up, landed items pulse; instant with reduced motion). Until it is merged, production shows their older look. Dragging tasks, links and kanban cards still needs a mouse; on phones those are changed by tapping |
| **Languages** (L1) | English and Swedish for the planning screens, sign-in, dashboard and theme switcher, with a test that fails on a missing translation. **In PR #8, not merged yet:** Shift HQ, Vacations and Boards in both languages, including the weekly-review PDF, and the test covers them too | Until PR #8 is merged, production shows the three tools in English (parts of Vacations in Swedish only). Server error messages are English. Holiday names in Vacations are Swedish in both languages. Printing was removed from scope |
| **Login and permissions** (S1–S5) | Production is **locked** until an admin is configured: no anonymous access. Only Google sessions count (a password login is refused even on a Google-linked account). Uninvited accounts are refused and queued for approval; invitations, roles, a permission table; all enforced on the server; team-limited team leads; sign-out clears cached data and the session stops working within 20 seconds; offline read-only with banner. Preview deployments use their own table | Operator screens and vacation requests. Shift HQ and Vacations keep their own older offline caches. Not yet tried on production: an uninvited real Google account, and inviting a colleague |
| **Excalidraw** (X1–X4) | The real Excalidraw editor; named boards saved and reopened; private until shared, no admin bypass; sharing; outside guests behind an admin switch; links | **Not live collaboration.** Saved changes from others appear within seconds; simultaneous saves are detected, not merged. The app says so on the Sketches page |
| **Optional AI** (AI1–AI3) | Nothing depends on AI | **Not built** |
| **Platforms** (W1–W3) | Responsive web app for the phone's browser with bottom tabs and full-screen panels; offline read-only kept | No install prompt or app icon (removed on request). iOS app sidelined |

### Excalidraw collaboration: the honest assessment

- The drawing component does not include collaboration. The official
  approach needs a relay server that keeps connections open
  ([excalidraw-room](https://github.com/excalidraw/excalidraw-room)).
- **Vercel's serverless functions can't host that relay.**
- **Supabase Realtime** (already part of the project's free plan) could
  carry the messages. It needs: the browser talking to Supabase directly,
  private channels with database policies so only people a board is shared
  with can join, and merge logic in the app. That is real security work,
  and it only makes sense once Google sign-in is live.
- No extra paid service is required for that route. It has not been
  started. Until then the app says clearly that boards are not live.

### iOS app

Sidelined, as the brief allows. `apps/ios` has never been compiled, knows
nothing about the new planning data, and will be refused by the API once
Google sign-in is on unless `APP_ACCESS_CODE` is set. Use the web app on
the phone (it can be added to the home screen).

## Next

In order.

1. **Owner: review and merge PR #8** (Shift HQ, Vacations and Boards in
   Swedish, with the shared look and motion). Merging deploys it.
2. **Owner: supply the OB rules.**
3. **Vacations on the planning model**: replace its S1/S2 and process list
   with teams, shifts and competencies from planning.
4. **Digital assignments** (optional toggle).
5. **Operator screens**: own schedule, training, competencies, leave requests.
6. **Live Excalidraw collaboration** over Supabase Realtime.
7. **Optional AI settings** (off and hidden by default).
8. Hour-level day grid, holidays in the schedule.

## Tech debt

- The main bundle is large (about 0.5 MB plus the holidays data and the
  Excalidraw chunk, both loaded only when needed). Split further.
- `workforce` and `attendance` are single JSON documents. Fine for 40
  people and a few years; move attendance to its own table if it grows.
- The access-code prompt stays as a fallback for local use.
- The planning screens poll every 30 seconds; there is no push.
- A few unused Swedish texts from the removed print screens remain in
  `src/i18n/sv.js`.
- `src/index.css` still holds styles from the old Vacations look
  (`.kinetic-card`, `.impact-heading`, the `:where(:root)` fallback colors);
  remove them once nothing uses them.
- Shift HQ, Vacations and Boards drag with the browser's built-in drag,
  which does not work by touch; the planning Schedule has its own
  long-press drag.

## Done

- 2026-07: Consolidated the three apps into this repo: dashboard, web app,
  iOS app (PR #1).
- 2026-10-25: Fixed the Codex findings: lost Shift HQ edits, Vacations
  overwriting the saved plan, share links, boards on phones.
- 2026-10-25: Moved to Vercel + Supabase, with concurrency-safe saves.
- 2026-10-25: Made the access code optional (PR #2), so the app is open
  while testing.
- 2026-11-09: Google login merged (PR #3). It has not been switched on: no admin or allow list is set in Vercel.
- 2026-11-09: Workforce planning phases 1–6 built on the working branch (PR #6, not merged).
- 2026-11-10: PR #6 merged and deployed; production sign-in activated; test accounts removed.
- 2026-11-15: The owner signed in on production with their own Google account and confirmed it works. PR #7 (docs) merged.

## Decisions

| Date | Decision | Why |
| --- | --- | --- |
| 2026-07 | Native SwiftUI for iOS, plus a web app | Best haptics and iOS feel; the web keeps desktop use |
| 2026-07 | Dashboard + separate tools, not one merged workflow | Keeps each tool's depth while giving one overview |
| 2026-10-25 | Host on Vercel with data in Supabase (one `app_state` table, one row per section) | Owner's choice. One JSON document per section keeps the original data models intact |
| 2026-10-25 | Google login through Supabase Auth with an email allowlist | Owner wants Google sign-in. Supabase is already in use, and the allowlist keeps random Google accounts out |
| 2026-10-25 | No login while testing; real data only after login is live | Owner wants no friction during testing |
| 2026-10-25 | Redesign follows `docs/design/HANDOVER.md`; mockups are visual specs, not code to copy | Design exploration done with the owner on a design canvas |
| 2026-10-25 | Three app-wide themes (Calm, Arcade, Night shift): same layouts, only tokens change. They replace the four Vacations-only themes | One visual language across the tools; the theme is a personal choice |
| 2026-10-25 | Status colors: green/amber/red mean coverage and work status only. Leave is blue (solid approved, dashed pending, grey draft, dotted requested) | Color should follow priority; holiday stripes were the loudest thing on screen |
| 2026-10-25 | Schedule zoom 3 → 6 → 12 → 18 months (Ctrl + scroll and −/+); operator cards that flip; Sketch tab with Excalidraw | Owner's picks from the design exploration |
| 2026-10-25 | Calm is the default theme; the theme is saved per browser until login can store it per user | Owner's choice. Light reads best on the floor |
| 2026-10-25 | Old `--accent` stays a fill that carries white text in every theme (Arcade `#3A7CA5`, Night `#7357E0`) | Tools and sign-in put white text on it; as text it is about 3:1 until each tool is redesigned |
| 2026-10-25 | Proposed, not yet planned: admin "All teams" page, roles, multi-team, work-account sign-in | From the handover. Needs a Strategy decision (who is it for) and Build work on auth; Design only builds the look until then |
| 2026-10-27 | Focus: people and skills, coverage, and today. Shift HQ supports; Boards frozen; Sketch parked | Owner wants one overview of team strength that replaces the Excel sheets (`docs/STRATEGY.md`) |
| 2026-10-27 | Users in order: owner, then shift managers and team leads, then operators | Each stage starts only when the one before is used weekly |
| 2026-10-27 | Data: display name, shift, certifications, system access (yes/no), vacations, "out today". No absence reasons, lateness, IDs or contact details | Real employee data isn't allowed in a hobby app; absence reasons are health data |
| 2026-10-27 | No lateness tracking | Employee monitoring needs the employer, HR and the union |
| 2026-10-27 | Certifications are an overview; the official GMP training record stays in the company system | The app isn't a validated system |
| 2026-10-27 | Google sign-in for everyone, invite-only; invite list moves into the app in R2 | Owner wants "just sign in with Google"; an open door would expose the team |
| 2026-10-27 | Web app on the phone first; native iOS app paused (moved to Later) | Owner doesn't need the iOS app, but sign-in must work on an iPhone |
| 2026-10-27 | Stay on free plans; add a daily keep-alive so Supabase doesn't pause | Owner's budget is the existing membership |
| 2026-10-27 | Multi-team admin and work-account SSO from the design handover move to Later | They come after the pilot; Google sign-in replaces work-account SSO for now |
| 2026-10-27 | New ideas go to `docs/IDEAS.md` first; Strategy triages them into the roadmap | Keeps the brainstorm out of the build threads |
| 2026-11-09 | The brief in `REQUIREMENTS.md` replaces the release order of 2026-10-27 and wins where they conflict | Owner's instruction |
| 2026-11-09 | Attendance records include sick and late, reversing the 2026-10-27 "no absence reasons, no lateness" rule | The brief asks for them. Flagged to the owner: get the employer's go-ahead before entering real people's sick/late records |
| 2026-11-09 | One branch and one draft PR (#6) for the whole build; PRs #4 and #5 merged into it and left open | Owner found scattered PRs confusing. Overrides "one PR per piece of work" for this build |
| 2026-11-09 | Admin is the configured `ADMIN_EMAIL`; everyone else is invited in the app; roles and a permission table are enforced on the server | First signup must never become admin; hiding buttons is not security |
| 2026-11-09 | Planning data is saved per entity with a version; an edit or undo based on an old version is refused | Concurrent edits and Undo must not overwrite a colleague |
| 2026-11-09 | Coverage is computed by matching people to positions and is always worded as "possible" | The whiteboard decides positions; one person can't fill two |
| 2026-11-09 | No OB rules or rates are built in | Collective-agreement terms must come from the owner |
| 2026-11-09 | Printing uses the browser's print (Save as PDF) with dedicated page layouts, not the old ASCII-only PDF writer | Swedish letters, A4/A3, portrait/landscape |
| 2026-11-09 | Excalidraw boards are private to the owner with no admin bypass; live collaboration deferred to Supabase Realtime | Vercel can't host a relay; no paid service needed, but it is real security work |
| 2026-11-09 | New dependency: `@excalidraw/excalidraw` (MIT), loaded only when a board is opened; fonts served from our own site | Requirement X1; no outside requests |
| 2026-11-09 | The web app is the product (installable PWA); the iOS app is sidelined | The brief; the iOS app would slow the web release |
| 2026-11-10 | Printing and install prompts removed from scope; receipts are an on-screen format | Owner's correction |
| 2026-11-10 | The production site is locked until an admin is configured; open access only on a home computer and on Vercel-protected previews | Owner: never release with anonymous admin access |
| 2026-11-10 | Preview deployments use their own table (`app_state_preview`) | Trying a branch must never touch production data |
| 2026-11-10 | The admin can be named in the database (`owners` in the admin section) as well as with `ADMIN_EMAIL`; the API cannot change either | The Vercel connector can't edit environment variables; the database route needs no redeploy |
| 2026-11-10 | Only OAuth (Google) sessions are accepted, checked on the server from the verified token | Email sign-up is open in Supabase by default; a password must never be a way in |
| 2026-11-10 | Coverage is matched per stretch of the shift | Time windows, part-day absences and training need time, not just head counts |
| 2026-11-10 | Vacations operators link to profiles by id; no name matching anywhere | Owner's correction |
| 2026-11-10 | The paused free Supabase project was restored; migrations 002 and 003 applied after a backup copy (`app_state_backup_20261110`) | Production was failing because the database had auto-paused; migrations verified byte-identical for existing data |
| 2026-11-10 | Production sign-in activated by naming the admin in the database, with no redeploy and no new environment variable | The owner finished the Google and Supabase steps; the app reads the `admin` row on every request |
| 2026-11-10 | The three temporary test accounts and their test-only records were deleted by exact id; no further test accounts were created on production | Owner's instruction; the owner's own login is the remaining check |
| 2026-11-10 | No keep-alive job for the free Supabase project | Owner: no automated activity just to avoid pausing; the paid plan is a separate spending decision |
| 2026-11-15 | The three older tools share the planning screens' look and motion through one stylesheet, `src/tools/tools.css`, on top of the theme tokens and `src/ui`; no tool keeps its own colors or toast | One visual language (D1); a theme change reaches every screen |
| 2026-11-15 | In Shift HQ a delete happens at once and is undone from the message; the app's own dialog is used only where Undo is not possible (deleting a board or a group with items) or the change is large (reset, remove operator) | Everyday work must not be slowed by questions (D3); browser pop-ups were untranslated and unstyled |
| 2026-11-15 | Shift HQ's weekly-review PDF download is kept and translated | It existed before the brief and is a file download, not the print workflow that was removed |
| 2026-11-15 | Text stored as data (task and log categories, leave statuses) stays English in the saved data and is translated when shown | No data migration; old data keeps working in both languages |
| 2026-12-06 | The upgrade brief is tracked in one table in this file; the audit, data plan, sitemap and demo live in `UPGRADE-2026-12.md` | One source of truth; no separate tracker |
| 2026-12-06 | Neither design PR (#9, #10) is merged wholesale; parts are reused once the navigation is decided | They conflict with each other and with the Vacations branch; #10 overflows on phones |
| 2026-12-06 | Impeccable is a project-only Claude skill in `.claude/skills/impeccable`, telemetry off, no hooks; never part of the web app | Owner's brief; hooks run outside approval |
| 2026-12-06 | Fresh backup `app_state_backup_20261206` plus restore test `app_state_restore_test` in the same Supabase project; checksums, counts and sampled records match | Owner's choice; required before any data change in the upgrade |
| 2026-12-06 | Scope for now: web app and mobile browser only. The iOS app and OB rules are out of scope until the owner says otherwise | Owner, after PR #11 went live |
| 2026-12-06 | Schedule's shift filter looks at one day (today, or the first day shown), not the whole range | Teams rotate; over two or more weeks almost everyone works every shift, so a range filter hid nobody (demo plant: 36 of 40 on Night) |
| 2026-12-06 | One leave record: dated leave entries in `attendance` are the only saved leave; Vacations becomes a week view of them (`UPGRADE-2026-12.md` §5a). The data migration itself still needs its own go-ahead | Owner approved the proposal; ends double leave and the year problem |
| 2026-12-06 | The 13 unlinked Vacations operators are not real people (demo leftovers and "123" tests). Hiding or removing them still needs its own go-ahead | Owner confirmed after the read-only review (§5b) |
| 2026-12-11 | PR #12 merged to production (owner's OK); real leave not moved yet. Next: group by shift (owner's pick) | Leave move waits for a separate go-ahead and a fresh backup |
| 2026-12-11 | Group by shift uses the same single focus day as the shift chips (today, or the first day shown), with an Off group | A rotating team works every shift over a few weeks, so grouping needs one day to mean anything |
| 2026-12-13 | Staffing strip shows the same focus day as the shift chips; on phones it replaces the bottom coverage rows (desktop keeps both) | One number per day, and the phone gets its screen back |
| 2026-12-13 | Owner preference: Claude does all repo work (tests, backups, merges) and only brings options or approval prompts | Owner's request |
| 2026-12-15 | Leave block (items 5–7): remove one day, remove placeholders (no-profile rows only, confirm + undo), Today's gaps link into Schedule | Owner chose "leave block, then design audit". Production leave move and production placeholder removal still each need the owner's own go-ahead |
| 2026-12-15 | Design audit fixes (Impeccable audit 14/20, P1 + P2): Dashboard Vacations card labelled as the weekly vacation plan (Coverage today stays the one answer for today); Boards labels and avatars pick dark or white text by contrast; 11 px text floor; 24 px tap targets; one Dashboard card style; collapsible sections are h2 | Owner chose "all P1 + P2 fixes". Report: /mnt/project-files/master-upgrade/design-audit-2026-12-15.md |
| 2026-12-20 | Block C items 8, 9, 11 built in one PR. Item 10 (team names in Vacations) held back: adopting `claude/vacations-planning-model` conflicts in 7 files (23 hunks) of leave and coverage code and depends on the production leave move | Owner chose "Block C, items 8–11". Item 10 needs its own decision |
| 2026-12-20 | Item 10 as labels only: planning team names in Vacations, no data or coverage change | Owner chose "Labels only, no data change" |
