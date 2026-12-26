-- People, their sessions, what each has connected, and which cards were assigned to them.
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

-- Every column named `sealed_…` holds text locked by the vault.
create table pulse_links (
  user_id text primary key references users (id) on delete cascade,
  url text not null,
  project_id text not null,
  project_name text not null,
  person_id text not null,
  person_name text not null,
  sealed_token text not null
);

create table github_links (
  user_id text primary key references users (id) on delete cascade,
  installation_id bigint not null,
  repository_id bigint not null,
  owner text not null,
  repo text not null
);

create table github_grants (
  user_id text primary key references users (id) on delete cascade,
  sealed_token text not null,
  expires_at timestamptz not null
);

create table github_app (
  only_one boolean primary key default true check (only_one),
  id bigint not null,
  slug text not null,
  client_id text not null,
  sealed_client_secret text not null,
  sealed_private_key text not null
);

-- A row here means the first look at this person's board has happened.
create table watched_boards (
  user_id text primary key references users (id) on delete cascade
);

create table assignments (
  user_id text not null references users (id) on delete cascade,
  ticket_id text not null,
  title text not null,
  assigned boolean not null,
  outcome text not null check (outcome in ('seen', 'pending', 'started', 'refused')),
  run_id text references runs (id),
  reason text,
  at timestamptz not null,
  primary key (user_id, ticket_id)
);

alter table runs add column owner_id text references users (id);
