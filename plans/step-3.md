# Step 3: connect Supabase, replace demo data

Goal: the same screens, but the data lives in Supabase and survives a refresh. Nothing about how it looks or behaves should change. Login is still step 4.

## What exists
- `supabase/schema.sql` (people, tasks, task_events, chains, bookings, two views), written before the app was built.
- Supabase clients in `src/lib/supabase/{client,server}.ts`, env names in `.env.example` (URL and publishable key only).
- The app: one zustand store holding tasks, chains, bookings, an event log and `me`. All logic is pure functions in `src/lib/vidhi/*`.

## Gaps between the schema and the app (must be fixed first)
| App has | Schema lacks |
|---|---|
| `passedTo` (task passed on to the next task) | column `passed_to` |
| `confirmedBy` (manager confirmed for the asker) | column `confirmed_by` |
| Per-task timeline lines (`events`) | covered by `task_events`, but event names differ: app uses got_it, marked_done, reassigned; schema uses accepted, submitted (no reassigned) |
| Planned next steps in a chain (`next`) | table or json column `chains.planned_steps` |
| People ids like `vikram` | uuid ids; keep a `slug` column so seed and code stay readable |
| Attendance (profile calendar) | no table; stays sample until a real source exists (check-in or biometric) |
| Spot-check marks (Overview) | no table; add `spot_checks` or keep local for now |
| Sample 12-week history on Analytics | none; see decision 5 |

Migration is additive and versioned: `supabase/migrations/0001_init.sql` (cleaned-up schema), `0002_seed_demo.sql` (optional demo seed).

## Build order
1. **Schema**: new migration with the gaps above, enum names matching the app, indexes, and `updated_at`.
2. **Server data layer** (`src/lib/vidhi/db/*`): one function per action (`gotIt`, `block`, `markDone`, `confirm`, `reopen`, `passOn`, `reassign`, `newAsk`, `book`, `nudge`). Each one runs in a single transaction: update the task row AND insert the `task_events` row. This keeps "every action writes an event" true by construction.
3. **Route handlers or server actions** that call the data layer and re-check the rules on the server (`actionsFor`, `canReassign`, proof required). The browser never decides.
4. **Store becomes a cache**: it loads tasks, chains, bookings and events from the server on start and after every action, and shows the same toasts. Pure logic files do not change.
5. **Seed and reset**: `seedDemo()` becomes an SQL seed with relative dates; "Reset demo data" calls a guarded endpoint (only while `DEMO_MODE=true`).
6. **Analytics views**: write the SQL views (pickup time, on-time rate, reopen rate, time lost waiting, founder wait) and test them, but leave the screens on labelled samples.
7. **Verify**: for every action click it in the browser, then read the row and the event row in Supabase; run check, build, tests for the data layer (against a local or branch database).

## Rules carried over
- Every action writes a `task_events` row, in the same transaction.
- Append-only events; archive instead of deleting tasks.
- Service-role key only on the server, never in a `NEXT_PUBLIC_` variable; `.env.local` never printed or committed.
- No real names or company data in the seed; fictional demo people only until the founder gives the real list.

## Decisions (agreed)
1. **Supabase project**: the user already has one and will add the keys to `.env.local` (URL, publishable key, secret key). I never read the values; I only check the variable names.
2. **Access without login**: server only. The browser never talks to the database; server code uses the secret key and re-checks every rule. "Viewing as" stays for the demo. RLS policies are added in step 4 with Google login.
3. **Who sees what**: enforced in server code now; RLS in step 4.
4. **Seed**: the fictional demo team and ~27 tasks, with relative dates. The real team replaces it at the pilot.
5. **Analytics**: stay on labelled sample figures in step 3. Real numbers from events come in a later step (so build order item 6 is only the SQL views, not wired to the screens).

## Step 3b: task comments and notification bell (agreed)
Communication stays on the task. No group chat, DMs, channels or calls.
- **Comments**: a comment box in the task drawer. Only the asker, the owner and the founder can see and write. Each comment is a `task_events` row (type `commented`), so it shows in the timeline.
- **Needs a reply**: a comment can be marked as a question; the other person sees it at the top of My tasks until they answer.
- **Bell**: header list of what changed for you (new ask, comment, reopened, confirmed), with an unread count. Needs a per-person `read_at` marker.
- **Clock**: comments never count as "time worked"; the clock moves only on status changes.
- Schema additions: event type `commented`, `needs_reply boolean` on the event, `notifications` table (person, task, event, read_at).
- Email or WhatsApp instant alerts are later, after the morning email in step 4.

## Not in this step
Google login, Google Calendar write, morning email, reminder job (step 4). Attendance source.
