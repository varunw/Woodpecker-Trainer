-- One row per time a student works through a position. Run after 0002.

create table attempts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references profiles (id) on delete cascade,
  position_id uuid not null references positions (id) on delete cascade,
  started_at  timestamptz not null default now(),
  finished_at timestamptz,                         -- null until the solution is complete
  solved      boolean not null default false,      -- true once the full solution is played
  mistakes    int not null default 0 check (mistakes >= 0)
);

-- Finding a student's latest attempt at a position.
create index attempts_user_position_started
  on attempts (user_id, position_id, started_at desc);

-- Row Level Security on, with no policies: only the server (secret key)
-- reads and writes attempts, after checking who is logged in.
alter table attempts enable row level security;
