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

## Admin flow

Admin creates a book (course), then adds positions (FEN) and their solutions.
Solutions are entered by playing the moves on a board. Students never see them.

## Data model

books(id, title, description), positions(id, book_id, sort_order, fen, solution: UCI moves text[]),
profiles(id, role: admin | student), attempts(user_id, position_id, solved, date)

## Rules

- Validate moves on the server only. Never send solutions to the browser.
- Secrets live in .env.local, never committed.
- Build small slices. Keep code simple and readable.
- Commit-ready code only: it must run without errors.
