-- Sample book for development. Run after migrations/0001_books_positions.sql.
-- Every solution was checked with chess.js: legal, forced replies, ends in mate.

with book as (
  insert into books (title, description)
  values ('Back Rank Basics', 'Short back-rank mates to warm up.')
  returning id
)
insert into positions (book_id, sort_order, fen, solution)
select book.id, p.sort_order, p.fen, p.solution
from book,
  (values
    (1, '2r3k1/5ppp/8/8/8/8/3R1PPP/3R2K1 w - - 0 1',   array['d2d8', 'c8d8', 'd1d8']),
    (2, '3r2k1/3r1ppp/8/8/8/8/5PPP/2R3K1 b - - 0 1',   array['d7d1', 'c1d1', 'd8d1']),
    (3, '6k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1',       array['d1d8']),
    (4, '2r3k1/5ppp/8/8/3Q4/8/q4PPP/3R2K1 w - - 0 1',  array['d4d8', 'c8d8', 'd1d8'])
  ) as p (sort_order, fen, solution);
