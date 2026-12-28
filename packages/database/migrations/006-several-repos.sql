-- A person can connect several repos, each with the branch its pull requests go to.
-- Repos connected before this keep `main`. From here on every new row must name its branch.
alter table github_links add column parent_branch text not null default 'main';

-- Only this factory writes the table, and it stops before it upgrades.
-- squawk-ignore ban-drop-default
alter table github_links alter column parent_branch drop default;

-- The new key below replaces this one, and the table holds a few rows per person.
-- squawk-ignore ban-drop-constraint
alter table github_links drop constraint github_links_pkey;

-- squawk-ignore adding-serial-primary-key-field
alter table github_links add primary key (user_id, repository_id);
