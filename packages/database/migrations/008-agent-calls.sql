-- Every question put to an agent, and which Gemini calls answered it.
create table agent_calls (
  id uuid primary key default gen_random_uuid(),
  run_id text not null references runs (id) on delete cascade,
  stage text not null,
  worker text not null,
  prompt text not null,
  at timestamptz not null,
  took_ms bigint check (took_ms >= 0),
  failed text
);
create index agent_calls_run on agent_calls (run_id, at);

-- Null on calls made before this, or outside a run. Tokens stay null when Google reports none.
alter table gemini_calls
  add column agent_call_id uuid,
  add column input_tokens bigint check (input_tokens >= 0),
  add column output_tokens bigint check (output_tokens >= 0);
-- Checked for new rows only: every older row holds null, so there is nothing to look through.
alter table gemini_calls
  add constraint gemini_calls_agent_call_id_fkey
  foreign key (agent_call_id) references agent_calls (id) on delete set null not valid;
create index gemini_calls_agent_call on gemini_calls (agent_call_id);
