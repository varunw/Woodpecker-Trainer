-- User profiles with a role. Run once in the Supabase SQL editor, after 0001.

create table profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  role       text not null default 'student' check (role in ('admin', 'student')),
  created_at timestamptz not null default now()
);

-- Users may read their own profile and nothing else. There are no insert,
-- update or delete policies, so nobody can change a role from the browser.
alter table profiles enable row level security;

grant select on profiles to authenticated;

create policy "Users can read their own profile"
  on profiles for select
  to authenticated
  using ((select auth.uid()) = id);

-- Every new login gets a student profile automatically.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, coalesce(new.email, ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Profiles for any logins that already exist.
insert into public.profiles (id, email)
select id, coalesce(email, '') from auth.users
on conflict (id) do nothing;
