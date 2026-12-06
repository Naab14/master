# Handoff

The exact checkpoint for the next session. **Read this and run
`git status` before doing anything else.** Don't restart or redo finished
work. Last updated 2026-12-06.

## Upgrade brief 2026-12-06 (current)

Thread "Upgrade Master shift-planning app", branch `claude/project-thread-kdj8el`.
**PR #11 merged and live 2026-12-06** (owner's OK): tracker in `ROADMAP.md` →
"Upgrade brief 2026-12-06", audit and plans in `UPGRADE-2026-12.md`, demo
`docs/demo/schedule-flow.html`, Impeccable skill files, backup
`app_state_backup_20261206` (restore-tested), and the 1 January guard
(`tools/vacation/planYear.js`, web and iOS).

Owner's answers 2026-12-06: no `APP_STATE_TABLE` override (Preview uses
`app_state_preview`); scope is web and mobile browser only (iOS app and OB
out); propose one leave record, don't migrate; show unlinked operators as
proposals, never auto-link.

Now (new PR, branch `claude/shift-filter-179656167729663`): shift chips and search in Schedule
(requirement 2, `workforce/logic/find.js`); leave proposal and unlinked
operator review in `UPGRADE-2026-12.md` §5a–5b. Waiting on the owner: decide
the leave record, confirm the 13 unlinked operators aren't real people.

## Where things are

| | |
| --- | --- |
| Production | https://master-mocha-pi.vercel.app — the code of PR #6 (commit `b472699`); `main` is at `7731f71` after the docs-only PR #7. **Google sign-in is active**; the admin is the owner's Google address. **The owner signed in on production with their own Google account and confirmed it works (2026-11-15)** |
| Pull requests | #6 merged (the whole build). #7 merged 2026-11-15 (docs only). **#8 open**: Shift HQ, Vacations and Boards in Swedish, with the shared look and the planning motion, from branch `claude/naab14-shift-management-qmu4s9` |
| Preview | https://master-git-claude-naab14-shift-manageme-f00fc0-naab14s-projects.vercel.app — behind Vercel login, uses the test table `app_state_preview` with the made-up demo plant, open without sign-in (by design, for previews only) |
| Database | Supabase project `master` (free plan). Migrations 001–003 applied. Backup copy of the original three sections: table `app_state_backup_20261110` |
| Uncommitted files | None |

Any further work starts from the latest `main` and opens a new PR. While
PR #8 is open, keep work on those three tools in it instead of opening
another.

## PR #8: the three older tools (roadmap item 3)

Built on the branch, **not on production until the PR is merged**.

| Part | What was done |
| --- | --- |
| Translation | Every text in `src/tools` goes through `t()` with Swedish in `src/i18n/sv.js`; the translation test (`src/i18n/i18n.test.js`) scans `src/tools` too. The weekly-review PDF is written in the chosen language |
| Look | Shared page header, buttons, segmented control, fields, side panel (`Sheet`), dialog (`Confirm`) and toasts; one stylesheet for the three tools, `src/tools/tools.css`, on theme tokens only |
| Motion | Views rise in, menus pop, board groups open by height, cards and tasks lift, a dragged item fades back while its target lights up, the landed item pulses. Instant with reduced motion (each tool's root has the `wf-page` class, which the reduced-motion rule covers) |
| Behaviour | Shift HQ deletes are immediate with Undo; browser pop-ups replaced by the in-app dialog; kanban cards move from a menu as well as by drag; refused board saves are reported; Shift HQ shows a day list on phones |

Checked for PR #8: lint clean, 233 tests pass, builds; driven in Chromium
against a local server on desktop and phone size, in English and Swedish,
in Calm and Night shift, and with reduced motion. The Vercel preview of the
branch loads the three tools in Swedish without errors (read-only check).
**Not checked:** a real phone, and production (not deployed).

Codex review of PR #8 (2026-11-15), one finding, fixed: Undo after dragging
a task saved an old copy of the task, so it could reopen a task completed
since, or bring back one deleted since. Undo now changes only the date of
the task as it is (`patchTask` in `manageclip/store.js`), with tests in
`manageclip/CalendarView.test.jsx`.

Known limits, also in the roadmap: Vacations keeps its own S1/S2 and
process list; holiday names stay Swedish; dragging in these three tools
uses the browser's drag and does not work by touch (tapping does the same
job).

## Configuration completed on 2026-11-10 (no secret values here)

| What | Where | By |
| --- | --- | --- |
| Google OAuth web client, with the Supabase callback as redirect address | Google Cloud | Owner |
| Google provider switched on, client ID and secret saved | Supabase → Authentication → Providers | Owner |
| Site URL set to the production address | Supabase → Authentication → URL Configuration | Owner |
| Admin account named (`owners`) and the public sign-in key saved (`authConfig.publishableKey`) | Production `admin` row in `app_state` | Claude, one SQL insert |

No Vercel environment variable was added and nothing was redeployed: the
API reads the `admin` row on every request. The service-role key stays only
in Vercel; the OAuth client secret stays only in Supabase.

## Temporary test accounts: removed

The three accounts created for the access tests were deleted on 2026-11-10,
selected by their exact ids, email addresses and a test marker set at
creation (`admin-test`, `lead-test` and `stranger-test` at
`master-test.invalid`). Their test-only access records (the preview table's
`admin` and `attendance` rows, which held nothing else) were removed too.

Checked afterwards: Supabase Auth holds no users, identities or sessions;
`boards`, `manageclip` and `vacation` in production are byte-identical to
the backup; the backup table has its three rows; the preview keeps its demo
rows (`boards`, `manageclip`, `workforce`).

## What still needs the owner

1. **Review and merge PR #8** when happy with it. Merging to `main` deploys
   to production; nothing in the database changes.
2. If Google says the app is in testing and blocks a colleague later:
   Google Cloud → OAuth consent screen → Publish app.
3. Supply the OB rules when ready.

Done by the owner: signed in on production and confirmed it works
(2026-11-15); merged PR #7.

## Checks run, with results

| Check | Where | Result |
| --- | --- | --- |
| Tests, lint, build | Repository at `b472699` | 231 tests pass, lint clean, builds |
| Sign-in page replaces the locked page | Production, desktop and phone | Yes; button enabled; no app content or stored data before sign-in |
| Button → Supabase → Google | Production | Return address is the production site; callback is `…supabase.co/auth/v1/callback`; Google accepts the request and shows its sign-in form (no redirect or client error) |
| Anonymous requests | Production, 15 read and write routes | All refused (401) |
| Invalid tokens: random text, a forged token claiming the admin address, the public key | Production, same 15 routes each | All refused (401) |
| Old access-code header; direct links to `#/schedule`, `#/admin`, … | Production | Refused; only the sign-in page shows |
| The build served contains the new Schedule, no print controls, no install manifest | Production bundle | Yes |
| Existing Shift HQ, Vacations and Boards data | Database | Byte-identical to the backup |
| Admin recognised, uninvited account refused and queued, team-lead limits, sign-out clears the browser and ends the session, password account refused | **Preview**, with real Supabase tokens for temporary accounts (since deleted) | Passed. Not repeated on production: that needs real Google accounts |

**Verified by the owner, not by Claude:** the owner's own Google login on
production works (confirmed 2026-11-15). Claude has not seen the signed-in
production screens (Schedule with real data, Access, sign-out).

**Not verified by anyone yet:** an uninvited real Google account on
production, and inviting a colleague. Whether a real phone was tried is not
recorded.

## Recovery

- **Bad release:** in Vercel → project `master` → Deployments, pick the
  previous production deployment → *Instant Rollback*. The older code works
  with the migrated database (the migration only allowed more section names).
  Note the older code has no sign-in.
- **Data:** the original `boards`, `manageclip` and `vacation` rows are in
  `app_state_backup_20261110`. To restore one:
  `update app_state a set data = b.data, version = a.version + 1 from app_state_backup_20261110 b where a.key = b.key and a.key = 'vacation';`
- **Undo migration 002** (only after deleting any `workforce`, `attendance`,
  `admin` or `sketches` rows): re-create the check constraint with the three
  original names.

## Database statements

Run by hand in the Supabase SQL editor, or through Claude.

```sql
-- Change or add an admin without a redeploy (replace the address)
update public.app_state
set data = jsonb_set(data, '{owners}', '["you@example.com"]'::jsonb), version = version + 1
where key = 'admin';
```

## Start it locally

```sh
npm --prefix apps/web install
npm --prefix apps/web run build
node backend/server.js            # http://localhost:3000, data in backend/data/db.json
# then: Setup → "Load the demo plant"
```

Local mode has no sign-in and treats you as admin. That is only possible
off the production site: with `VERCEL_ENV=production` the API is locked
unless an admin is configured.

## Spending and availability

No paid service, plan, credit or domain was added. Supabase stays on the
free plan. One free open-source package (`@excalidraw/excalidraw`).

The free Supabase project pauses after about a week without use; then the
site can't load data until it is restored (free, a few minutes, data
kept; Claude or the Supabase dashboard can do it). No automatic keep-alive
was added. Avoiding the pause entirely needs the paid Supabase plan: that
is a spending decision for the owner, not taken here.

## Exact next action

1. PR #8: answer review comments (Codex reviews once the PR is marked
   ready), fix what they find, and wait for the owner to merge. Do not
   merge without the owner's instruction.
2. After the merge: check on production that Shift HQ, Vacations and Boards
   show in both languages and that the owner's existing data in them is
   intact (the PR changes no stored data).
3. Then continue with `ROADMAP.md` → Next.

## Map of the code added in this work

```
backend/auth.js                  who is calling; production lock; Google-only sessions
backend/access.js                roles, permission table
backend/core.js                  routes: /api/me, /api/admin/*, /api/workforce/*, /api/attendance/*, /api/sketches/*
api/index.js                     Vercel function; preview deployments use app_state_preview
supabase/migrations/002, 003     more sections; preview table (both applied)
apps/web/src/workforce/logic/    planning rules + tests (time, schedule, coverage, attendance, training, import)
apps/web/src/workforce/store.jsx load, optimistic save, conflicts, undo, offline cache
apps/web/src/workforce/*View.jsx Schedule, People, Attendance, Training, Setup, Admin (Access), Sketch
apps/web/src/workforce/motion.js pulse and glide helpers; CSS motion in workforce.css
apps/web/src/tools/vacation/sharedPeople.js  operators linked to profiles by id
apps/web/src/i18n/               English/Swedish
apps/web/src/tools/tools.css     look and motion shared by Shift HQ, Vacations and Boards (PR #8)
```
