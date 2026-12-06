# Upgrade plan, December 2026

The owner's brief of 2026-12-06: improve the live app without rebuilding it
or touching real data. This file holds the audit, the data-safety plan, the
navigation proposal and the demo. **Status per requirement lives in
[`ROADMAP.md`](ROADMAP.md) → "Upgrade brief 2026-12-06"**, not here.

Everything below was checked on 2026-12-06 from the repository, Vercel's
deployment list, read-only counts in Supabase, and the app run locally on
made-up data. No production data was written. No real names appear here.

## 1. What is actually built

| Item | State | What it holds | Overlaps | Recommendation |
| --- | --- | --- | --- | --- |
| `main` at `de41ff3` | **Live.** Production deployment `dpl_9G6K…` (READY) runs this commit | Everything through PR #8 (merged 2026-11-15) | none | Base for all new work |
| PR #9 draft, `claude/sweet-curie-pqtr18` | Preview only. 1 commit, 18 files | `#/design` workshop page; `Panel`, `StatTile`, `PageHeader` in `src/ui` | Adds the **same three files** as #10, plus `App.jsx`, `ui.css`, `ROADMAP.md` → merge conflict with #10 | Don't merge as is. Reuse the three controls once the nav decision is made; the workshop page is optional |
| PR #10 draft, `design/rethink` | Preview only. 5 commits, 78 files, +11.8k/−2.2k (authored by another tool, "Antigravity") | New `AppShell`, 4 themes (adds Pop), Lucide icons, Radix menus and dialogs, self-hosted fonts, 06:00 daily brief, mono schedule grid, coverage ticks that don't rely on colour | Conflicts with #9 (6 files) and with the Vacations branch (`Dashboard.jsx`, `sv.js`, `tools.css`, `CoverageRows.jsx`, `ui.jsx`) | Don't merge wholesale. Worth reusing: phone tabs with a More sheet (`shell/nav.js`), coverage ticks, sticky name column. Seen on phone: the header overflows (Plan leave and the date label are cut off) |
| `claude/vacations-planning-model` | Preview only, **no PR**. 9 commits, 31 files | Vacations rows = planning teams, coverage = planning processes; one ISO-week helper | Overlaps #10 in 5 files | Basis for requirement 10 and part of 1. Needs its own PR after the leave decision (§5) |
| Older branches (`consolidate…`, `naab14-shift-management…`, `design/foundation`, `strategy/direction`) | Merged | — | — | Can be deleted later by the owner |
| This work, `claude/project-thread-kdj8el` | Draft PR | Docs, demo, Impeccable skill files. No app code yet | Touches `docs/` only, plus `.claude/` | — |

Also found: **all three open branches start from the current `main`**, so
nothing on `main` is missing from them; nothing on them is on production.

## 2. Where data lives (verified)

| Where | Table | Evidence |
| --- | --- | --- |
| Production site | `app_state` in Supabase project `master` (`wsqpjlhhfonkqhrxqgre`, eu-north-1) | `api/index.js` picks `app_state` unless `VERCEL_ENV=preview` or `APP_STATE_TABLE` is set; production rows were last written 2026-11-30 |
| Vercel previews | `app_state_preview`, same project | Same line of code. **Not fully verified:** Claude can't read Vercel's environment variables (403), so it can't rule out an `APP_STATE_TABLE` override. Owner check in §3 |
| Local runs | `backend/data/db.json` on that computer | Never leaves the machine; ignored by git |

Production holds, by count only: 29 profiles, 42 Vacations operators,
66 leave blocks (32 approved, weeks 15–45, 23 with per-day statuses),
22 attendance entries, plus boards, Shift HQ, sketches and access settings.
The preview table holds the made-up demo plant; 11 Vacations names appear in
both tables, and all 11 are demo-plant names (no real names in previews).

### Findings that matter

1. **Leave jumps a year on 1 January 2027.** Vacations stores leave as week
   numbers with no year. The Schedule turns them into dates using the
   *current* year (`useVacationToolAbsences` in `src/workforce/derive.js`).
   On 1 January all 66 blocks will show in weeks 15–45 of **2027** and
   vanish from 2026. Nothing is lost in the database, but the Schedule,
   Dashboard and coverage will be wrong from that day.
2. **The same leave can be saved twice.** Schedule → Plan leave writes dated
   entries to `attendance`; Vacations writes week blocks to `vacation`. The
   two don't know about each other.
3. **12 Vacations operators point at profiles that no longer exist**; 11 of
   them carry demo-plant names and had 3 leave blocks (rechecked
   2026-12-06 12:55 UTC: 13 unlinked, all inactive, none with leave; see
   §5b). These look like the
   "template placeholders" of requirement 6. 1 production profile also has a
   demo-plant surname: the owner should confirm whether it is real.
4. **The backup is too old.** `app_state_backup_20261110` has only the three
   original sections from before planning data existed.

## 3. Backup, restore test and rollback plan

**Done 2026-12-06** (owner chose the Supabase backup table). Tables
`app_state_backup_20261206` (all 7 sections, with `backed_up_at`) and
`app_state_restore_test`, both RLS on with no policies and no access for
`anon`/`authenticated`. Verified: all 7 sections have identical md5, size and
`version` in live, backup and restore; every workforce collection has the
same count (29 profiles, 29 memberships, 29 qualification sets, 4 teams,
3 shift types, 8 patterns, 6 pattern assignments, 20 requirements, 8 skills,
2 certificates, 2 templates…) and 5 records per collection, picked by id,
are equal; Vacations 42 operators, 66 blocks, 23 with per-day statuses,
settings and demand equal; attendance 22 entries. `app_state` was not
written. Steps as planned:

1. **Snapshot**: copy every `app_state` row into a new table
   `app_state_backup_<date>` in the same project (RLS on, no policies, like
   the existing backup). Record per section: `version`, `updated_at`, byte
   length and an md5 checksum.
2. **Restore test, isolated**: copy the snapshot into a second new table
   `app_state_restore_test` that no deployment reads. Compare with the live
   rows: checksums, then counts (profiles, teams, qualifications, shift
   types, patterns and assignments, overrides, leave blocks and per-day
   statuses, attendance entries, settings), then 5 records per collection by
   stable id. Only pass/fail and counts are reported; no names leave
   Supabase.
3. **Optional off-site copy**: the same JSON saved as a file on the owner's
   computer, never in GitHub.
4. **Rollback without losing newer edits**: restore per section and per
   entity, never the whole table. Before a restore, compare the row's
   `version` with the snapshot; if it moved, restore only the entities the
   change touched (planning data is per-entity with versions already).
5. **Owner checks needed:** in Vercel → Project `master` → Settings →
   Environment Variables, confirm that `APP_STATE_TABLE` is **not** set for
   Preview (or tell Claude what it is set to).

## 4. Navigation: current vs proposed

```mermaid
flowchart LR
  subgraph Current["Current (main)"]
    D0[Dashboard] --- S0[Schedule]
    S0 --- P0[People] --- A0[Attendance] --- T0[Training]
    H0[Shift HQ] --- V0[Vacations] --- B0[Boards] --- K0[Sketches]
    SU0[Setup] --- AC0[Access, admin]
  end
  subgraph Proposed["Proposed"]
    TD[Today] -->|gap link: date, shift, line| SC
    SC[Schedule] --> SCv1[Shifts view]
    SC --> SCv2[Vacation view]
    SC --> SCv3[Staffing view]
    PE[People] -->|open schedule for person| SC
    AT[Attendance]
    HQ[Shift HQ, desktop top level]
    MO[More] --> TR[Training]
    MO --> BO[Boards]
    MO --> SK[Sketches]
    MO --> HQp[Shift HQ, phone]
    AD[Admin] --> SE[Setup]
    AD --> AX[Access, admin only]
  end
```

Phone tabs: **Today, Schedule, People, Attendance, More**. Desktop sidebar:
Today, Schedule, People, Attendance, Shift HQ; then More (Training, Boards,
Sketches); then Admin (Setup, Access).

| Current page | Destination | Decision | Why it helps a shift manager |
| --- | --- | --- | --- |
| `#/dashboard` | Today `#/today` | Keep top level, rename; `#/dashboard` keeps working | First screen at shift start: today's gaps with a link straight to the date, shift and line. No separate staffing numbers: it uses the Schedule's calculation |
| `#/schedule` | Schedule, Shifts view | Keep top level | The one calendar |
| `#/vacation` | Schedule, Vacation view | Merge as a view; keep the old page until the new view passes its tests; `#share=` links keep opening the old snapshot | Leave is planned where its effect on shifts is visible, with one saved record |
| Coverage rows in Schedule and Vacations | Schedule, Staffing view + pinned strip | Merge as a view | One staffing number, the same on Today and Schedule |
| `#/people` | People | Keep top level | One person record; links to that person's schedule instead of owning a calendar |
| `#/attendance` | Attendance | Keep top level (phone tab) | Team leads register every shift |
| `#/shifts` (Shift HQ) | Desktop top level; phone first item in More plus a card on Today | Shortcut | Daily leader standard work, but mostly at a desk |
| `#/training` | More | Nest | Planned weekly or monthly |
| `#/boards` | More | Nest | Project work, not shift-critical |
| `#/sketch` | More | Nest; guests still land here directly | Occasional use |
| `#/setup` | Admin group | Nest; same permission as today | Configured rarely |
| `#/admin` (Access) | Admin group | Nest; admin role only, enforced by the server | Unchanged security |
| `#/ui`, `#/design` | Hidden | Unchanged | Developer pages |

Deep links keep working: every old hash still opens its page. New links add
context, for example `#/schedule?d=2027-01-05&view=vacation&team=blue&shift=D`,
so switching views keeps the date and team.

## 5. Decisions needed from the owner

1. **Backup destination** (§3).
2. **One leave record.** Recommended: dated leave entries (with year) are
   the only saved leave; the Vacations week grid becomes a view of them.
   Existing week blocks are converted once, after the backup, keeping their
   per-day statuses. Full proposal in §5a (2026-12-06), awaiting the owner.
3. **Ship the 1 January guard early.** A code-only fix that reads year-less
   leave blocks as 2026, so nothing moves on 1 January. No data change; it
   needs a merge and deploy before 2027-01-01.

## 5a. One leave record (approved by the owner 2026-12-06)

The owner approved this design on 2026-12-06. Nothing below is built or
migrated yet; the production migration needs its own go-ahead.

**Today there are two stores.** Schedule → Plan leave saves one dated entry
per working day in `attendance` (via `/api/attendance/ops`, conflict-safe
per entry). Vacations saves week blocks (`startWeek`–`endWeek`, a status,
optional per-day statuses, and since PR #11 a `year`) inside the whole
`vacation` section (PUT of the full section). The Schedule reads both and
merges them for display, so the same leave can exist twice and an edit in
one place doesn't reach the other.

**Proposal: dated leave entries in `attendance` are the only saved leave.**

| | Today | Proposed |
| --- | --- | --- |
| Where leave is saved | `attendance` entries **and** `vacation.vacationBlocks` | `attendance` entries only |
| Shape | entry per working day; block per week range | entry per working day, grouped by a `leaveId` (one request = one group) |
| Status | `tentative` flag; block `status` + `dayStatuses` | one `status` per entry: `requested`, `approved`, `declined` (`tentative` stays readable as `requested`) |
| Year | entries are dated; blocks had none | dates only, so no year problem |
| Saving | entries per entity; Vacations PUTs the whole section | per entry with its version, so two people editing never overwrite each other |
| Vacations week grid | its own blocks | a view of the entries, grouped by ISO week; editing a week writes entries |
| Schedule Day view | reads both | edit one date = change one entry (requirement 5) |

What stays in `vacation`: operators' process certifications, weekly demand
(`demand`, `demandByYear`) and settings. Those aren't leave.

**Migration, later and only with the owner's go-ahead:**

1. Fresh backup table, restore test, checksums (as on 2026-12-06).
2. Dry run on a copy in the preview table: each approved/requested block of
   a **linked** operator becomes entries for that person's working days,
   keeping per-day statuses; source `vacations`, same `leaveId` per block.
3. Compare: per person and date, the Schedule's away days before and after
   must be identical; count of blocks = count of `leaveId` groups.
4. Production run in one write, then Vacations reads entries. The old
   blocks stay read-only for one release as a fallback, then are removed.
5. Blocks of unlinked operators are not converted; they are listed for the
   owner first (there are none today, §5b).

Open points for the owner: should leave on non-working days (weekends
inside a vacation week) be saved, or only working days as Plan leave does
today? Recommended: working days only, so totals match Attendance.

**Built on PR #12 (2026-12-06), behind a switch.** `workforce/logic/leave.js`
(tested) turns Vacations edits into entry operations and entries back into
week blocks. Entries carry `leaveId` (one request) and `leaveStatus` (draft,
pending, requested, approved; drafts never count as absence). Vacations
reads and writes entries once its settings say `leaveStore: 'shared'`;
until then nothing changes. Schedule → Plan leave now also writes a
`leaveId`, so its leave appears in Vacations. The switch is the move itself:
a "Move leave" banner in Vacations, shown only to an admin and **never on
production** (`/api/me` now reports `env`), converts the blocks, keeps the
old ones as `legacyVacationBlocks` and empties `vacationBlocks`, so nothing
is counted twice. Leave is saved on working days only (Mon–Fri when the
person has no shifts), so the Schedule no longer marks days off as away.

Verified in Chromium against the local server (2027-01-05): the Schedule's
away days on working days were identical before and after the move; 3
linked blocks became 15 entries in 3 groups, 10 blocks of unlinked
operators were kept aside; leave planned in the Schedule showed as a week
block in Vacations on desktop and phone; status change, delete and Undo in
Vacations changed the entries.

Production needs, with the owner's go-ahead: lift the production guard on
the banner (or run the same conversion by hand after a fresh backup), then
compare as in step 3.

## 5b. Unlinked Vacations operators (review only, 2026-12-06)

Read-only query on production, 12:55 UTC. **13 operators** in Vacations
have no live People profile: 12 point at a profile id that no longer exists
and 1 was never linked. All 13 are **inactive**, have **no certifications**
and **no leave**. 11 carry demo-plant names (the demo plant's generated
people, ids `p16`–`p20` and `p35`–`p40`) and 2 are named "123" (test
entries). Every one of the 29 People profiles already has a linked operator,
so there is **no profile to propose as a match**. The owner confirmed
(2026-12-06) that none of these 13 is a real person; hiding or removing
them still needs its own go-ahead. Nothing was linked or changed. The names are in the
project's private files, not in GitHub.

## 6. Demo

[`demo/schedule-flow.html`](demo/schedule-flow.html): open it in a browser.
Desktop and phone side by side sharing one made-up plan. Flow: Schedule →
Tue 5 Jan 2027 → Vacation → tap Bo Dalmyr → preview coverage → Cancel →
Reload. It shows a qualification gap when headcount is enough
(5/5 people, 0/1 Serialization). Confirm saves only in that browser.

Checked with Playwright: Cancel and a real page reload leave the saved plan
unchanged (4 periods); Confirm adds one and survives reload; Today's gap list
and the Schedule strip use the same calculation; no script errors.

The same flow in today's app (`main`, local, demo plant) already previews
coverage and saves nothing on Cancel (checked on desktop and phone, including
after reload), but it starts from a header button instead of the day, and it
cannot show 2027 leave from Vacations correctly.

## 7. Impeccable

- Official installer (`npx impeccable@4.13.2 install --providers=claude
  --scope=project`) **failed here**: the cloud container can't reach
  `impeccable.style`.
- Installed instead by the documented manual copy: `.claude/skills/impeccable`
  from `github.com/pbakaus/impeccable` at commit `d33c7a7` (skill 4.13.1,
  launcher 0.1.35). Telemetry is off for the project
  (`.impeccable/config.json`). **No hooks installed**: the optional hook runs
  a downloaded engine after every edit, outside approval; left off until the
  owner decides.
- Not a dependency of the web app; nothing is added to `apps/web`.
- The launcher runs (`impeccable context`). The mechanical detector found 0
  issues in `ScheduleView.jsx`, `LeaveSheet.jsx`, `App.jsx` and
  `workforce.css`. **`/impeccable init`, `critique` and `audit` have not
  run**: the skill loads only in a new Claude Code session, and `init` needs
  the owner's answers. No `PRODUCT.md` or `DESIGN.md` yet.
- To finish: open a new Claude Code session on this branch and run
  `/impeccable init`, then `/impeccable critique` and `/impeccable audit` on
  the Schedule and navigation.

## 8. OB pay: inputs needed from the owner

Kept separate; nothing blocks Schedule. To configure OB the app needs:

1. The OB periods: weekdays and clock times (evenings, nights, weekends).
2. Which holidays and eves count, and as which period.
3. The compensation per period: amount per hour, or a percentage of what.
4. What wins when periods overlap.
5. Whether breaks count, and any minimum or rounding.
6. Whether rules differ for consultants and permanent staff, and from which
   date the rules apply.
