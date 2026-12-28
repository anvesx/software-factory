-- Chat messages are history; sequence allocation is serialized per thread below.
create table messages (
  id text primary key, customer_id text not null, thread_id text not null references threads (id),
  client_id text not null, seq bigint not null, sender text not null, author text, text text not null,
  about text, sent_as text, at timestamptz not null, unique (thread_id, client_id), unique (thread_id, seq)
);
create index messages_thread_seq on messages (thread_id, seq);
create trigger messages_are_history before update or delete on messages for each statement execute function refuse_change();
