-- Books (courses) and their positions.
-- Run this once in the Supabase SQL editor, before seed.sql.

create table books (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  description text not null default '',
  created_at  timestamptz not null default now()
);

create table positions (
  id         uuid primary key default gen_random_uuid(),
  book_id    uuid not null references books (id) on delete cascade,
  sort_order int  not null check (sort_order > 0),
  fen        text not null,
  -- UCI moves for both sides, starting with the side to move, e.g. {d2d8,c8d8,d1d8}
  solution   text[] not null check (cardinality(solution) > 0),
  created_at timestamptz not null default now(),
  unique (book_id, sort_order)
);

-- Row Level Security on, with no policies: the public (anon) key can read
-- nothing. Only the server, using the secret key, can read these tables.
-- That keeps solutions out of the browser.
alter table books enable row level security;
alter table positions enable row level security;
