-- What each Gemini call costs, in micros: whole millionths of a US dollar.
-- A row starts with the most the call could cost, and is settled once the real cost is known.
create table gemini_calls (
  id uuid primary key default gen_random_uuid(),
  at timestamptz not null,
  model text not null,
  micros bigint not null check (micros >= 0),
  settled boolean not null default false
);
create index gemini_calls_at on gemini_calls (at);
