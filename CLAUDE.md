# Vidhi: task portal for VTPL

Read `AGENTS.md` too: it has the template's rules (Next.js 16, shadcn, don't edit `src/components/ui/`).

## The client and the problem
- Client: Vidhaatri (VTPL). The firm designs and builds storage and movement machinery for warehousing (dark stores, e-commerce, quick commerce).
- The founder is involved in everything, including daily cheque signing. Asks between people are made verbally or in chat, get forgotten, handoffs are dropped (e.g. production says "ready", nobody dispatches), and it turns into a blame game.
- The founder is very analytical. He wants data on where time was lost, not verbal explanations.
- **v1 scope: the founder + the accounts team only** (about 5 people). Other departments come later; pilot choice is the founder's call.

## The product spec
`docs/vidhi-demo.html` is the approved clickable demo. It is the spec. Open it in a browser and match its screens, rules, colours and copy.
`docs/hero-metrics-laptop.png` shows the approved Analytics screen.

### Core rules
1. Every ask = one person asks one named person, with a deadline and a priority (High / Medium / Low).
2. Statuses: sent (awaiting reply) → accepted ("Got it") → review (marked done, waiting for the requester to confirm) → done. Also blocked (reason required) and cancelled.
3. **Verification**: "Mark done" moves a task to review. Only the requester can Confirm or Reopen (reason required). Some tasks need proof before Mark done (UTR number, challan number, file link, signed approval). Reopens are counted per person.
4. **Reminders**: no "Got it" after 24h → remind; after 48h → tell their manager; overdue → daily nudge.
5. **Handoffs**: "Pass on" marks your step done and creates the next task in the same chain, starting a new clock.
6. **Colours**: red = overdue, orange = due today, blue = coming up, green = done. Lists are sorted by priority, then deadline.
7. **Calendar booking**: 15-minute slots on someone's Google Calendar, only when they are free; needs a reason and optionally a linked task.
8. **Morning email** at 9:30 am with the person's day.
9. Admin (founder) pages: Overview, Analytics, Handoffs, People (search + profile with performance and attendance).

### Analytics: three hero metrics (decided using systems thinking)
1. **Done right, on time**: confirmed by the deadline and not reopened, out of all due. Target 85%.
2. **Time lost waiting**: hours per task with nobody working on it (before pickup, between handoffs, blocked, waiting to confirm). Target under 10h.
3. **Team waiting on you**: average hours approvals wait on the founder. Target under 4h.
Clicking a hero shows the breakdown, "What drives it" and one "Lever to pull". Everything else lives under a "More analytics" dropdown. Optimise for a laptop screen (1366×768): heroes plus breakdown visible without scrolling.
Task counts / busyness are deliberately not hero metrics.

## Data
- `supabase/schema.sql`: tables `people`, `tasks`, `task_events`, `chains`, `bookings`. **Every action writes a row to `task_events`**; analytics are computed from it.
- Supabase clients: `src/lib/supabase/client.ts` (browser) and `server.ts` (server). Env vars in `.env.example`.

## Build order (use case by use case, as agreed with the founder)
1. Task dashboard **without login, on hardcoded demo data** (port `docs/vidhi-demo.html` into this Next.js app: My tasks, Asks I've sent, task detail drawer, New ask, Pass on, Confirm/Reopen).
2. Admin pages: Overview, Analytics (3 heroes), Handoffs, People.
3. Connect Supabase (schema above), replace demo data.
4. Google login with company Gmail; Google Calendar booking; morning email; reminder job.
Backend work waits until the product works on demo data.

## Design rules
- White background, Inter font, one blue for actions; red/orange/blue/green only for urgency and status.
- Charts: use the shadcn chart component (recharts) already in the template. One y-axis per chart. Legend for 2+ series. Hover tooltips.
- Keep it simple: when in doubt, cut it or put it in a dropdown.
- Copy: plain English, sentence case, no jargon.

## Remove from the template when you start
The demo dashboards that don't apply (crypto, patient-monitoring, logistics, infrastructure, etc.). Keep the layout, sidebar, theme and the `tasks` / `users` pages as starting points.
