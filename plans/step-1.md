# Step 1 plan: task dashboard on demo data

Spec: `docs/vidhi-demo.html` (read in full). Scope: no login, no Supabase, hardcoded demo data. Admin pages (Overview, Analytics, Handoffs, People) are step 2.

Before coding: `node_modules` is not installed, so I will run `npm install` first and read the Next.js 16 docs in `node_modules/next/dist/docs/` as AGENTS.md requires.

## 1. Demo screens → routes and components

All under `src/app/(main)/dashboard/`, each route co-locating its `_components/` (AGENTS.md rule). Anything used by more than one screen goes in `src/app/(main)/dashboard/_components/vidhi/`.

| Demo screen | Route | Main components |
|---|---|---|
| My tasks (`vTasks`) | `/dashboard/tasks` (replaces template page) | `my-tasks.tsx`, `task-table.tsx` (grouped rows), `confirm-panel.tsx`, `bookings-card.tsx` |
| Asks I've sent (`vWaiting`) | `/dashboard/sent` | `sent-asks.tsx` (filter chips, table), reuses `task-table` |
| Book time (`vBook`) | `/dashboard/book` | `book-time.tsx` (slot grid + form) |
| Morning email (`vMail`) | `/dashboard/morning-email` | `morning-email.tsx` |
| Task detail drawer (`drawer`, `timeline`, `chainHTML`) | shared, opened from any screen | `task-drawer.tsx` (shadcn `Sheet`), `task-timeline.tsx`, `handoff-chain.tsx` |
| New ask / Pass on (`askM`) | shared dialog | `ask-dialog.tsx` (shadcn `Dialog`), incl. "Type it the way you'd say it" parser |
| I'm blocked / Mark done (proof) / Reopen | shared dialogs | `blocked-dialog.tsx`, `done-dialog.tsx`, `reopen-dialog.tsx` |
| Sidebar + "Viewing as" | dashboard layout | `vidhi-sidebar.tsx`, `viewing-as-select.tsx` |
| Header bar ("Demo data · no login", Book time, New ask) | per page header | `page-header.tsx` |

Shared small pieces: `status-badge`, `priority-badge`, `due-pill` (red/orange/blue/grey/green per CLAUDE.md), `kpi-card`, `legend`, `task-actions` (the one function that decides which buttons a task shows, ported from `acts()`).

Not in step 1 (stay as links that are hidden or marked "soon"): Overview, Analytics, Handoffs, People, profile, spot check, "Ask your data".

## 2. Demo data and state

- **`src/data/vidhi-demo.ts`**: one typed file with the same 5 people (Vikram, Ravi, Priya, Anil, Meera and their managers), the 3 handoff chains (`PAY-W49`, `GST-NOV`, `CLOSE-NOV`), all ~27 tasks, the 1 sample booking, and the busy blocks per calendar. Types: `Person`, `Task`, `Chain`, `Booking`, `TaskEvent`.
- Dates are written relative to "now" as in the demo (`at(-3, 17)`, `ago(30)`), so overdue / today / tomorrow always look right whenever it is opened. A `seedDemo()` function returns a fresh copy (used for "Reset demo data").
- **`src/stores/vidhi/vidhi-store.ts`** (zustand): `tasks`, `chains`, `bookings`, `me`, drawer id, dialog state. Actions: `gotIt`, `block`, `unblock`, `markDone(proof)`, `confirm`, `reopen(reason)`, `passOn`, `newAsk`, `nudge`, `book`, `reset`. Every action also pushes an event onto the task, ready to become `task_events` rows in step 3.
- Pure logic (`isLate`, `tone`, `groupTasks`, `sortByPriorityThenDue`, `flagFor` reminder text, `dur`, `when`) goes in `src/lib/vidhi/` with no React, so it can be reused for analytics and unit-checked.
- State is in memory only. A page refresh resets to the seed (same as the demo). Because dates depend on the clock, the store is created on the client and pages render after mount, to avoid hydration mismatches.

## 3. Template pages and sidebar items to remove

**Sidebar:** replace the entire `sidebar-items.ts` (Dashboards, Pages, Legacy, Misc, Authentication, etc.) with:
- Admin (founder only): Overview, Analytics, Handoffs, People. Shown with a "soon" badge and disabled in step 1.
- My work: My tasks (count), Asks I've sent (count), Book time, Morning email.
- Footer: "Viewing as" switcher and "Reset demo data". Remove `support-card`, `nav-user`.

**Header:** remove GitHub repositories menu, account switcher, layout controls, and the search dialog (the demo has none). Keep the sidebar trigger. Theme: stay light and white; hide the theme switcher.

**Routes to delete** (`src/app/(main)/dashboard/`): `academy, analytics, calendar, chat, coming-soon, crm, crypto, default, ecommerce, file-manager, finance, hr, infrastructure, invoice, kanban, logistics, mail, patient-monitoring, productivity, products, profile, roles, users, (legacy)`, plus `src/app/(main)/chat`, `src/app/(main)/mail`. The template `tasks` page is replaced by My tasks. `/dashboard` redirects to `/dashboard/tasks`.

**Keep for now:** `layout.tsx` shell, `(main)/auth/*` (needed for step 4 Google login; restyle later), `unauthorized`, preferences store. The marketing landing page `(external)` is replaced by a redirect to `/dashboard/tasks`.

Also: `src/data/users.ts` (template users) removed; `APP_CONFIG` name changed to Vidhi; app logo becomes the "V" mark.

## 4. Build order inside step 1 (I stop after each and tell you what to click)

1. Cleanup, shell, sidebar, "Viewing as", store and data. Check + build.
2. **My tasks** with grouping, colours, actions Got it / I'm blocked / Mark done (with proof) / Pass on, task drawer, Confirm / Reopen. Check + build.
3. **Asks I've sent** (filters, Nudge, Confirm / Reopen). Check + build.
4. **New ask** dialog (including the "type it" fill-in) and Pass on. Check + build.
5. **Book time** and **Morning email**. Check + build.

Note: the New ask / Confirm-Reopen / drawer pieces are needed by My tasks, so they land with screen 2 and screens 3–5 reuse them. I'll still hand it back to you after each screen.

## 5. Things I noticed, and need a decision on

1. **Admin items in the sidebar.** Your brief says "Admin section only for the founder", but admin pages are step 2. My default: show them for the founder as disabled "soon" items. Alternative: hide them until step 2.
2. **Default landing for the founder.** The demo lands the founder on Overview. Until step 2 exists, the founder lands on My tasks. Fine?
3. **Demo bits I'm leaving out because they aren't in your step-1 list:** the AI "type it" parser is in the New ask dialog in the demo, so I'm including it (it is a simple regex, not a model call). Say if you'd rather drop it.
4. **AGENTS.md says "run validation only when asked".** You asked for `npm run check` and `npm run build` after each screen, so I will. There is no test command.
5. **Dark mode and theme presets** from the template are ignored; the demo is white only, light scheme.

Waiting for your OK before writing any code.
