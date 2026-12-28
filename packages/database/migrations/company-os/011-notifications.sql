-- A person's notifications. A row is written with the run move that caused it, and holds no ticket text.
create table notifications (
  id bigint generated always as identity primary key,
  user_id text not null references users (id) on delete cascade,
  run_id text not null references runs (id) on delete cascade,
  -- The run's version after the move, so one move makes one row per person.
  version bigint not null,
  kind text not null
    check (kind in ('plan-approval', 'merge-approval', 'question', 'paused', 'failed', 'done')),
  at timestamptz not null,
  read_at timestamptz,
  unique (user_id, run_id, version)
);
create index notifications_of_user on notifications (user_id, id desc);
create index notifications_unread on notifications (user_id) where read_at is null;
