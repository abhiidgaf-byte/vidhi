# Step 1 logic: how Vidhi works (for review, before more code)

Source of truth: `docs/vidhi-demo.html` and CLAUDE.md. This page only fixes the rules and the data flow so we agree before building further.

## 1. The one object: a task (an "ask")
One person asks one named person. It has: title, asker (`from`), owner (`to`), priority, deadline, status, optional proof requirement, optional chain (handoffs), and timestamps: `created`, `acceptedAt`, `submittedAt`, `doneAt`.

## 2. Status flow (who can move it)

| From | Action | Who | To | Notes |
|---|---|---|---|---|
| (new) | New ask | anyone | sent | clock starts at `created` |
| sent | Got it | owner | accepted | sets `acceptedAt` = end of "waiting before pickup" |
| sent | I'm blocked | owner | blocked | reason required, asker sees it |
| accepted | Mark done | owner | review | proof required if the ask says so; sets `submittedAt` |
| accepted | Pass on | owner | done (my step) + new task for next person | see section 4 |
| blocked | Unblocked | owner | accepted | |
| review | Confirm done | asker only | done | sets `doneAt`; this is the only way to "done" |
| review | Reopen | asker only | accepted | reason required; reopen count +1 for the owner; clears proof |
| open | Nudge | asker | no change | toast only in step 1 |

"Cancelled" is in CLAUDE.md but not in the demo, so it is not built in step 1.

## 3. Time and colour rules (all computed, nothing stored)
- Overdue = open, not in review, deadline passed. A task in review is never "overdue": the clock is on the asker to confirm.
- Colour: red overdue, orange due today, blue due within 2 days, grey later, green done.
- Groups on My tasks: Overdue / Today / Tomorrow or the day after / Next week. Sort: High, Medium, Low, then earliest deadline.
- Reminder text on a row, derived from age: sent 24h+ "Reminder sent"; sent 48h+ "[manager] alerted" (or "reminded twice" if no manager); review "Waiting on X to confirm"; reopened "Reopened N×"; overdue "Daily nudge on". In step 1 these are labels only; the real reminder job is step 4.

## 4. Handoff chains
- "Pass on" ends my step immediately (status done, `submittedAt = doneAt = now`) and creates the next task from me to the next person, in the same chain, with a new clock.
- If the task had no chain, one is created (`H-<id>`).
- Per step we measure: waited before pickup (`created` to `acceptedAt`) and worked (`acceptedAt` to `submittedAt`). The longest wait after step 1 is flagged "Most time lost" when over 24h.

## 5. Who sees what (viewing as)
- My tasks: tasks where `to = me`. Confirm panel: tasks where `from = me` and status review. Bookings: where I am booker or booked.
- Asks I've sent: tasks where `from = me`, open. Filters are status-based.
- Switching person closes any open drawer or dialog. Admin links show for the founder only (disabled "soon" in step 1).

## 6. State and data flow
```
vidhi-demo.ts (seed, relative dates)  ->  zustand store (tasks, chains, bookings, me, now, dialog, openTaskId)
        ^ Reset demo data                        |  actions: gotIt, block, markDone, confirm, reopen, newAsk, passOn, book
                                                 v
pages read store -> pure functions in src/lib/vidhi (colours, groups, flags, timeline) -> render
```
- All rules live in `src/lib/vidhi/*` (pure, no React). Components only call store actions.
- Rendering waits until mounted (dates depend on the clock). `now` refreshes every minute and after each action.
- Memory only: refresh resets to the seed, same as the demo.

## 7. Calendar booking (step 1 is simulated)
15-minute slots, 10:00 to 18:00, next 4 working days (Sunday off, today skipped after 5 pm). Busy blocks are sample data per person. Only free, future, not-yet-booked slots can be picked. A booking needs a slot and a one-line reason; a linked task is optional.

## 7b. Morning email (preview only)
Built from the same data: due today / overdue groups, "Please confirm" list, meetings booked today. No sending in step 1.

## 7c. Decided with you (supersedes the demo where different)
1. **Pass on:** my step closes at once and the next person's clock starts. The asker of my step gets a notice ("Anil passed this to Ravi") and can Reopen my step if something looks wrong. A reopened step goes back to me; the next person's task stays but shows a "Previous step reopened" warning.
2. **Confirming:** the asker confirms or reopens. If the asker has not acted 24h after "Mark done", the asker's manager can confirm or reopen too (the timeline says "Confirmed by Ravi, for Vikram"). For asks made by the founder there is no manager, so only he can.
3. **Founder's reach:** sees every ask and chain across the team (Admin pages) and can **reassign** any open ask to someone else when it is stuck. Reassigning keeps the history, resets the pickup clock for the new owner and logs "Reassigned by Vikram from Anil to Meera". New action, not in the demo. Other people cannot reassign.
4. **Escalation:** no "Got it" after 24h: remind the owner. After 48h: tell the **founder** directly (not the manager). Overdue: daily nudge to the owner. In step 1 these show as labels on rows, the real job comes in step 4.

5. **Proof on Pass on:** optional. Proof is only checked at Mark done.
6. **Event log:** every action (ask, got it, blocked, unblocked, done, confirm, reopen, pass on, reassign, nudge) appends one event `{taskId, actor, type, at, detail}` to a single list in the store. The task timeline and later analytics are built from it, so step 3 maps straight to `task_events`.
7. **Blocked past deadline:** stays overdue (red), as in the demo.

Effects on the build: add a `reassign` store action and button (founder only, in the drawer); add a manager-can-confirm rule to `actionsFor()`; add a "pass-on notice" event for the asker; change the 48h flag text to "Vikram alerted".

## 8. Decisions I need from you
1. **Pass on skips confirmation.** The demo marks my step done straight away, but CLAUDE.md says only the requester can confirm. Recommend: keep the demo behaviour (the next person's task is the proof), and say so in the dialog. Alternative: send my step to review first.
2. **Proof on Pass on.** Should a task that needs proof (e.g. UTR) be allowed to Pass on without it? Recommend: no, ask for the proof first.
3. **Event log.** Every action should write an event (CLAUDE.md). Right now the store only records events on Reopen and derives the rest from timestamps. Recommend: add a single append-only `events` list (who, what, task, time) now, so step 3 maps straight to `task_events`.
4. **Overdue while blocked.** A blocked task past its deadline stays red/overdue (as in the demo). Confirm.
5. **Who can nudge/reopen.** Only the asker, as in the demo. Founder cannot act on other people's tasks. Confirm.

## 9. Where the code is now
Already written but not yet compiled or run: data, logic, store, shared UI (badges, table, actions, drawer, chain, dialogs). Not written yet: sidebar and layout shell, the four screens. I paused there, no check or build has been run.
