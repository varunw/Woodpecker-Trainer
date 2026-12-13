"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Chess } from "chess.js";
import { Chessboard, type PieceDropHandlerArgs } from "react-chessboard";
import { boardTheme } from "@/lib/board";
import { checkSolution } from "@/lib/solution";
import { useTapToMove } from "../useTapToMove";
import { savePosition } from "./actions";
import { INPUT, PRIMARY, SECONDARY } from "./styles";

type Props = {
  bookId: string;
  positionId: string | null; // null = new position
  initialFen: string;
  initialMoves: string[];
};

export default function PositionEditor({
  bookId,
  positionId,
  initialFen,
  initialMoves,
}: Props) {
  const [fenInput, setFenInput] = useState(initialFen);
  const [fen, setFen] = useState<string | null>(initialFen || null); // loaded FEN
  const [moves, setMoves] = useState<string[]>(initialMoves); // UCI, both sides
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  // Replay the recorded moves to get the current board and the move list.
  const { boardFen, sans } = useMemo(() => {
    if (!fen) return { boardFen: "start", sans: [] as string[] };
    const game = new Chess(fen);
    const sans = moves.map(
      (m) =>
        game.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] })
          .san,
    );
    return { boardFen: game.fen(), sans };
  }, [fen, moves]);

  const orientation = fen?.split(" ")[1] === "b" ? "black" : "white";
  const problem = fen ? checkSolution(fen, moves) : "Load a position first.";

  function load() {
    const value = fenInput.trim();
    try {
      new Chess(value);
    } catch {
      setError("That FEN isn't a valid position.");
      return;
    }
    if (moves.length > 0 && value !== fen && !window.confirm("Loading a new FEN clears the recorded moves. Continue?")) {
      return;
    }
    if (value !== fen) setMoves([]);
    setFen(value);
    setError(null);
  }

  // A move by drag or by tap, for either side. Returns false if it isn't legal.
  function tryMove(from: string, to: string): boolean {
    if (!fen || saving) return false;
    const game = new Chess(boardFen);
    const move = game
      .moves({ verbose: true })
      .find(
        (m) =>
          m.from === from && m.to === to && (!m.promotion || m.promotion === "q"),
      );
    if (!move) return false;
    setMoves([...moves, move.lan]);
    setError(null);
    return true;
  }

  const tap = useTapToMove({ fen: boardFen, enabled: !!fen && !saving, onMove: tryMove });

  function onPieceDrop({ sourceSquare, targetSquare }: PieceDropHandlerArgs) {
    return targetSquare ? tryMove(sourceSquare, targetSquare) : false;
  }

  function save() {
    if (!fen || problem) return;
    startSaving(async () => {
      // On success the server redirects back to the book page.
      const result = await savePosition(bookId, positionId, fen, moves);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex gap-2">
        <input
          value={fenInput}
          onChange={(e) => setFenInput(e.target.value)}
          placeholder="Paste a FEN, e.g. 6k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1"
          className={`${INPUT} font-mono text-sm`}
        />
        <button type="button" onClick={load} className={SECONDARY}>
          Load
        </button>
      </div>

      {fen && (
        <div className="flex flex-col gap-6 sm:flex-row">
          <div className="w-[min(400px,90vw)] shrink-0">
            <Chessboard
              options={{
                ...boardTheme,
                id: "editor",
                position: boardFen,
                boardOrientation: orientation,
                onPieceDrop,
                onPieceDrag: tap.clearSelection,
                onSquareClick: tap.onSquareClick,
                squareStyles: tap.squareStyles,
                allowDragging: !saving,
                dragActivationDistance: 6,
              }}
            />
          </div>

          <div className="flex flex-1 flex-col gap-3">
            <p className="text-sm text-muted">
              Play the solution for both sides.{" "}
              {moves.length % 2 === 0 ? "Next: the student's move." : "Next: the opponent's reply."}
            </p>

            <ol className="flex flex-col gap-1 font-mono text-sm">
              {sans.map((san, i) => (
                <li key={i} className="flex gap-3">
                  <span className="w-20 text-muted">
                    {i % 2 === 0 ? "Student" : "Opponent"}
                  </span>
                  {san}
                </li>
              ))}
            </ol>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMoves(moves.slice(0, -1))}
                disabled={moves.length === 0 || saving}
                className={SECONDARY}
              >
                Undo
              </button>
              <button
                type="button"
                onClick={() => setMoves([])}
                disabled={moves.length === 0 || saving}
                className={SECONDARY}
              >
                Clear
              </button>
            </div>
          </div>
        </div>
      )}

      {(error ?? (fen && moves.length > 0 && problem)) && (
        <p role="alert" className="text-sm text-red-600">
          {error ?? problem}
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={save}
          disabled={!!problem || saving}
          className={PRIMARY}
        >
          {saving ? "Saving…" : "Save position"}
        </button>
        <Link href={`/admin/books/${bookId}`} className={SECONDARY}>
          Cancel
        </Link>
      </div>
    </div>
  );
}
