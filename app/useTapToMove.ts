"use client";

import { useState, type CSSProperties } from "react";
import { Chess, type Square } from "chess.js";
import type { SquareHandlerArgs } from "react-chessboard";

// Tap a piece, then tap where it should go. Works next to drag and drop.
// The chosen move is passed to onMove as from/to squares; the caller plays it
// the same way as a dropped piece. Only pieces of the side to move can be
// picked, and only legal target squares are offered.

const SELECTED: CSSProperties = { backgroundColor: "rgba(200, 146, 95, 0.55)" };
const TARGET: CSSProperties = {
  backgroundImage: "radial-gradient(circle, rgba(43, 33, 24, 0.28) 22%, transparent 24%)",
};
const CAPTURE: CSSProperties = {
  backgroundImage: "radial-gradient(circle, transparent 62%, rgba(43, 33, 24, 0.3) 64%)",
};

export function useTapToMove({
  fen,
  enabled,
  onMove,
}: {
  fen: string; // the position on the board now
  enabled: boolean; // false while a move is being checked, after solving, ...
  onMove: (from: string, to: string) => void;
}) {
  // The selection belongs to one position: once the board changes, it's gone.
  const [picked, setPicked] = useState<{ fen: string; square: string } | null>(null);
  const selected = enabled && picked?.fen === fen ? picked.square : null;

  const game = parse(fen);
  const targets =
    game && selected ? game.moves({ square: selected as Square, verbose: true }) : [];

  function onSquareClick({ square }: SquareHandlerArgs) {
    if (!enabled || !game) return;
    const move = targets.find((m) => m.to === square);
    if (move) {
      setPicked(null);
      onMove(move.from, move.to);
      return;
    }
    const piece = game.get(square as Square);
    const canPick = piece && piece.color === game.turn() && square !== selected;
    setPicked(canPick ? { fen, square } : null);
  }

  const squareStyles: Record<string, CSSProperties> = {};
  if (selected) {
    squareStyles[selected] = SELECTED;
    for (const m of targets) squareStyles[m.to] = m.captured ? CAPTURE : TARGET;
  }

  return { squareStyles, onSquareClick, clearSelection: () => setPicked(null) };
}

// null for anything chess.js can't read (for example a board with no position yet).
function parse(fen: string): Chess | null {
  try {
    return new Chess(fen);
  } catch {
    return null;
  }
}
