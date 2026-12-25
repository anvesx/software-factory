-- One row per run, and a history that is only ever added to.
-- The lock holds two programs that start at once, which would otherwise collide while creating.
select pg_advisory_xact_lock(hashtext('run-store migrations'));

create table if not exists runs (
  id text primary key,
  customer_id text not null,
  ticket_id text not null,
  repo text not null,
  state text not null,
  resume_state text,
  waiting_for text,
  version integer not null,
  attempt integer not null,
  factory_version text not null,
  updated_at timestamptz not null
);

-- The states left out are the final ones, see `isFinal` in the contracts.
create unique index if not exists one_live_run_per_ticket on runs (customer_id, ticket_id)
  where state not in ('closed', 'failed', 'cancelled');

create table if not exists run_events (
  run_id text not null references runs (id),
  customer_id text not null,
  version integer not null,
  at timestamptz not null,
  from_state text,
  to_state text not null,
  actor text not null,
  note text not null,
  primary key (run_id, version)
);

-- `body` is json, not jsonb: signed records must come back exactly as they went in.
create table if not exists evidence (
  number bigint generated always as identity primary key,
  run_id text not null references runs (id),
  customer_id text not null,
  kind text not null,
  body json not null
);

create or replace function refuse_change() returns trigger language plpgsql as $$
begin
  raise exception '% is history and is never changed', tg_table_name;
end $$;

create or replace trigger run_events_are_history before update or delete on run_events
  for each statement execute function refuse_change();

create or replace trigger evidence_is_history before update or delete on evidence
  for each statement execute function refuse_change();
