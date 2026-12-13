# Woodpecker Method Chess Trainer

Web app for my chess students to solve positions from books, Woodpecker-style.
Only my students use it. Not public.

## Stack

Next.js (App Router), TypeScript, Tailwind, chess.js, react-chessboard,
Supabase (Postgres + auth), deploy on Vercel.

## Student flow

- Profile page lists available books.
- Training page: chessboard. Correct move -> opponent's reply is auto-played.
  Full solution complete -> celebration effect (confetti).
  Wrong move -> red cross effect, move is taken back.
  "Next" button below the board on the right goes to the next position.
- Cycles (Woodpecker): a student works through a whole book once per cycle, one
  open cycle per book at a time, started from the profile page. A position's clock
  starts when it appears; only the first finished attempt per position in a cycle
  counts. The profile shows each finished cycle's clean count and solving time.

## Admin flow

Admin creates a book (course), then adds positions (FEN) and their solutions.
Solutions are entered by playing the moves on a board. Students never see them.

## Data model

books(id, title, description), positions(id, book_id, sort_order, fen, solution: UCI moves text[]),
profiles(id, email, role: admin | student), cycles(id, user_id, book_id, number, started_at, finished_at),
attempts(id, user_id, position_id, cycle_id, started_at, finished_at, solved, mistakes)

SQL lives in supabase/migrations (run in order in the Supabase SQL editor) and supabase/seed.sql.

## Accounts

Email + password, invite-only: public sign-up is off in Supabase. The admin creates
student logins on /admin/students (Supabase admin API); a trigger gives each one a
`student` profile. That page can also set a new password or delete a student, never an admin.
Anyone signed in can change their own password on /account (current password required).
Roles change only via SQL (or later the admin pages), never from the browser.
Pages use requireUser / requireAdmin (lib/auth.ts); server actions check getCurrentUser.

## Deploy

Vercel deploys main automatically on every push. Environment variables (the same names
as .env.example) are set in the Vercel dashboard; SUPABASE_SECRET_KEY is marked Sensitive.
Vercel function region: Seoul (icn1), next to the Supabase project (ap-northeast-2).
Supabase Auth Site URL points at the Vercel address. Local dev uses the same database.

## Rules

- Validate moves on the server only. Never send solutions to the browser,
  except on admin pages behind requireAdmin (the position editor needs them).
- Secrets live in .env.local, never committed.
- Build small slices. Keep code simple and readable.
- Commit-ready code only: it must run without errors.
