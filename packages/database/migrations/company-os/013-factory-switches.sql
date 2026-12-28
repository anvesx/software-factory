-- The latest append-only row is the factory's durable emergency stop state.
create table factory_switches (
  number bigint generated always as identity primary key,
  stopped boolean not null,
  by_whom text not null,
  at timestamptz not null,
  note text not null check (length(note) <= 500)
);
create index factory_switches_newest on factory_switches (number desc);
create trigger factory_switches_are_history before update or delete on factory_switches
  for each statement execute function refuse_change();
