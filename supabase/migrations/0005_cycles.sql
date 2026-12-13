-- Woodpecker cycles: a student works through a whole book once per cycle,
-- then starts the next one. Run after 0004.

create table cycles (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references profiles (id) on delete cascade,
  book_id     uuid not null references books (id) on delete cascade,
  number      int not null check (number >= 1),
  started_at  timestamptz not null default now(),
  finished_at timestamptz,                -- null while the cycle is open
  unique (user_id, book_id, number)
);

-- At most one open cycle per student and book.
create unique index cycles_one_open
  on cycles (user_id, book_id) where finished_at is null;

-- Every new attempt belongs to a cycle. Attempts made before this
-- migration have none and are left out of cycle stats.
alter table attempts
  add column cycle_id uuid references cycles (id) on delete cascade;

create index attempts_cycle on attempts (cycle_id);

-- Row Level Security on, with no policies: only the server (secret key)
-- reads and writes cycles, after checking who is logged in.
alter table cycles enable row level security;
