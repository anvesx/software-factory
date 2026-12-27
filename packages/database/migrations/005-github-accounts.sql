-- Which GitHub account each person signed in with, so an approval there can be traced to them here.
create table github_accounts (
  user_id text primary key references users (id) on delete cascade,
  github_id bigint not null unique,
  login text not null
);
