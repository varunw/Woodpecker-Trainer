-- Reordering positions. Run after 0003.

-- Check "one position per number in a book" at the end of each statement
-- instead of row by row, so a single UPDATE can swap two numbers.
alter table positions drop constraint positions_book_id_sort_order_key;
alter table positions
  add constraint positions_book_id_sort_order_key
  unique (book_id, sort_order) deferrable initially immediate;

-- Swap the numbers of two positions in the same book.
create function public.swap_position_order(a uuid, b uuid)
returns void
language sql
set search_path = ''
as $$
  update public.positions p
  set sort_order = case p.id
    when a then (select sort_order from public.positions where id = b)
    else (select sort_order from public.positions where id = a)
  end
  where p.id in (a, b)
    and (select book_id from public.positions where id = a)
      = (select book_id from public.positions where id = b);
$$;

-- Only the server (secret key) may call it.
revoke execute on function public.swap_position_order(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.swap_position_order(uuid, uuid)
  to service_role;
