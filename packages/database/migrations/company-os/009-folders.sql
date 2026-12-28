-- Private Company OS folders and threads. They are retained so sync never resurrects archived threads.
create table folders (
  id text primary key, customer_id text not null, owner_id text not null references users (id),
  name text not null, repo text, created_at timestamptz not null,
  unique (id, owner_id), unique (customer_id, owner_id, repo)
);
create unique index folders_owner_name on folders (customer_id, owner_id, lower(name));
create table threads (
  id text primary key, customer_id text not null, owner_id text not null, folder_id text not null,
  run_id text references runs (id), title text not null, created_at timestamptz not null, archived_at timestamptz,
  foreign key (folder_id, owner_id) references folders (id, owner_id), unique (customer_id, owner_id, run_id)
);
create index threads_folder_live on threads (folder_id, created_at desc, id desc) where archived_at is null;
create index threads_owner_live on threads (customer_id, owner_id, created_at desc, id desc) where archived_at is null;
