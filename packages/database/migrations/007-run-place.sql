-- A run keeps the repo and parent branch it started with, so a later change of the connection
-- cannot move it. Older runs have no repo number and were all built on `main`.
alter table runs add column repository_id bigint;
alter table runs add column parent_branch text not null default 'main';

-- Only this factory writes the table, and it stops before it upgrades.
-- squawk-ignore ban-drop-default
alter table runs alter column parent_branch drop default;
