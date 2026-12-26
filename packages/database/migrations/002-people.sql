-- People, their sessions, and who each run belongs to.
-- The first admin is made by hand:
--   insert into users (email, role) values ('you@example.com', 'admin');

create table users (
  id text primary key default gen_random_uuid()::text,
  -- The Google account. Empty until the first sign-in.
  subject text unique,
  email text not null check (email like '%_@_%'),
  name text,
  role text check (role in ('viewer', 'requester', 'approver', 'owner', 'admin')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  last_sign_in_at timestamptz
);
create unique index one_user_per_email on users (lower(email));

create table user_changes (
  number bigint generated always as identity primary key,
  user_id text not null references users (id),
  at timestamptz not null,
  by_whom text not null,
  note text not null
);
create trigger user_changes_are_history before update or delete on user_changes
  for each statement execute function refuse_change();

create table sessions (
  secret_hash text primary key,
  user_id text not null references users (id) on delete cascade,
  expires_at timestamptz not null
);
create index sessions_of_user on sessions (user_id);

alter table runs add column owner_id text references users (id);
