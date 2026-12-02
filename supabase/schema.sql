-- Vidhi database schema (Supabase / Postgres)
-- Run this in Supabase: SQL Editor -> New query -> paste -> Run.
-- Core idea: every action on a task is saved as an event with a timestamp.
-- All analytics (pickup time, waiting time, on-time rate, reopen rate) are calculated from task_events.

create extension if not exists "pgcrypto";

-- People (founder + accounts team for v1)
create table if not exists people (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  email       text unique not null,           -- company Gmail
  role        text not null,                  -- e.g. 'Founder', 'Accounts head'
  department  text not null default 'Accounts',
  manager_id  uuid references people(id),     -- who gets the 48h escalation
  is_admin    boolean not null default false, -- founder sees Overview, Analytics, People
  created_at  timestamptz not null default now()
);

-- Handoff chains (e.g. weekly payment run: Anil -> Ravi -> Founder -> Anil)
create table if not exists chains (
  id          uuid primary key default gen_random_uuid(),
  code        text unique,                    -- e.g. 'PAY-W49'
  name        text not null,
  created_by  uuid references people(id),
  created_at  timestamptz not null default now()
);

-- Tasks (asks)
create type task_status as enum ('sent','accepted','blocked','review','done','cancelled');
create type task_priority as enum ('High','Medium','Low');

create table if not exists tasks (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  note          text,
  from_id       uuid not null references people(id),  -- who asked
  to_id         uuid not null references people(id),  -- who owes it
  priority      task_priority not null default 'Medium',
  due_at        timestamptz not null,
  status        task_status not null default 'sent',
  proof_required text,                                -- e.g. 'Payment UTR number', null = none
  proof_value   text,
  blocked_reason text,
  reopen_count  int not null default 0,
  recurrence    text,                                 -- e.g. 'monthly:7', 'weekly:fri'
  chain_id      uuid references chains(id),
  chain_step    int,
  created_at    timestamptz not null default now(),
  accepted_at   timestamptz,
  submitted_at  timestamptz,                          -- marked done, waiting for confirmation
  done_at       timestamptz                           -- confirmed by the requester
);
create index if not exists tasks_to_idx on tasks(to_id, status);
create index if not exists tasks_from_idx on tasks(from_id, status);

-- Every action, with a timestamp. This is the source of truth for analytics.
create type event_type as enum ('asked','reminded','escalated','accepted','blocked','unblocked','submitted','confirmed','reopened','passed_on','cancelled','nudged','deadline_changed');

create table if not exists task_events (
  id         bigserial primary key,
  task_id    uuid not null references tasks(id) on delete cascade,
  type       event_type not null,
  actor_id   uuid references people(id),      -- null when Vidhi (the system) did it
  detail     text,                             -- reason, proof, old->new deadline, etc.
  at         timestamptz not null default now()
);
create index if not exists task_events_task_idx on task_events(task_id, at);

-- 15-minute calendar bookings (also created on Google Calendar)
create table if not exists bookings (
  id          uuid primary key default gen_random_uuid(),
  by_id       uuid not null references people(id),
  with_id     uuid not null references people(id),
  starts_at   timestamptz not null,
  minutes     int not null default 15,
  task_id     uuid references tasks(id),
  need        text not null,                   -- Discuss / Approval / Decision / Stuck / Update
  detail      text not null,
  google_event_id text,
  outcome     text,                            -- Resolved / Task created / Follow up
  created_at  timestamptz not null default now()
);

-- Example analytics view: pickup time per task (hours)
create or replace view task_pickup as
select t.id, t.to_id, t.from_id,
       extract(epoch from (t.accepted_at - t.created_at))/3600.0 as pickup_hours
from tasks t where t.accepted_at is not null;

-- Hero metric 1: done right, on time (last 30 days)
create or replace view hero_done_right_on_time as
select round(100.0 * count(*) filter (where done_at <= due_at and reopen_count = 0) / nullif(count(*),0), 1) as pct
from tasks where done_at >= now() - interval '30 days';

-- Seed: replace with the real team before the pilot
insert into people (name, email, role, is_admin) values
  ('Vikram Rao','founder@example.com','Founder',true)
on conflict (email) do nothing;
