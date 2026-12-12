"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Chess } from "chess.js";
import { Chessboard, type PieceDropHandlerArgs } from "react-chessboard";
import { checkMove } from "./actions";

type Status = "playing" | "checking" | "wrong" | "solved";

const WRONG_FLASH_MS = 700;
const REPLY_DELAY_MS = 400;

const STATUS_TEXT: Record<Status, string> = {
  playing: "Your move",
  checking: "Checking…",
  wrong: "Not the move. Try again.",
  solved: "Solved!",
};

const NEXT_BUTTON =
  "rounded-md bg-zinc-900 px-5 py-2 font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300";

type Props = { positionId: string; fen: string; nextHref: string | null };

export default function TrainingBoard({ positionId, fen, nextHref }: Props) {
  const gameRef = useRef(new Chess(fen));
  const movesRef = useRef<string[]>([]);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const [position, setPosition] = useState(fen);
  const [status, setStatus] = useState<Status>("playing");
  const [wrongSquare, setWrongSquare] = useState<string | null>(null);

  // Face the board toward the side to move at the start.
  const boardOrientation = fen.split(" ")[1] === "b" ? "black" : "white";

  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach(clearTimeout);
  }, []);

  function later(fn: () => void, ms: number) {
    timersRef.current.push(setTimeout(fn, ms));
  }

  function playUci(uci: string) {
    const move = gameRef.current.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci[4],
    });
    movesRef.current.push(move.lan);
    setPosition(gameRef.current.fen());
  }

  async function submit(targetSquare: string) {
    setStatus("checking");
    let result;
    try {
      result = await checkMove(positionId, movesRef.current);
    } catch {
      result = { correct: false } as const;
    }

    if (!result.correct) {
      setStatus("wrong");
      setWrongSquare(targetSquare);
      later(() => {
        gameRef.current.undo();
        movesRef.current.pop();
        setPosition(gameRef.current.fen());
        setWrongSquare(null);
        setStatus("playing");
      }, WRONG_FLASH_MS);
      return;
    }

    const { reply, done } = result;
    if (reply) {
      later(() => {
        playUci(reply);
        finish(done);
      }, REPLY_DELAY_MS);
    } else {
      finish(done);
    }
  }

  function finish(done: boolean) {
    if (!done) {
      setStatus("playing");
      return;
    }
    setStatus("solved");
    import("canvas-confetti").then(({ default: confetti }) =>
      confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } }),
    );
  }

  function onPieceDrop({ sourceSquare, targetSquare }: PieceDropHandlerArgs) {
    if (status !== "playing" || !targetSquare) return false;

    // Find the legal move; auto-promote to a queen.
    const move = gameRef.current
      .moves({ verbose: true })
      .find(
        (m) =>
          m.from === sourceSquare &&
          m.to === targetSquare &&
          (!m.promotion || m.promotion === "q"),
      );
    if (!move) return false;

    playUci(move.lan);
    submit(targetSquare);
    return true;
  }

  return (
    <div className="w-[min(480px,90vw)]">
      <div className="relative">
        <Chessboard
          options={{
            position,
            boardOrientation,
            onPieceDrop,
            allowDragging: status === "playing",
          }}
        />
        {wrongSquare && (
          <WrongCross square={wrongSquare} orientation={boardOrientation} />
        )}
      </div>

      <div className="mt-4 flex items-center justify-between">
        <p
          className={
            status === "wrong"
              ? "text-red-600"
              : status === "solved"
                ? "font-semibold text-green-600"
                : "text-zinc-600 dark:text-zinc-400"
          }
        >
          {STATUS_TEXT[status]}
          {status === "solved" && !nextHref && " Last position in this book."}
        </p>
        {nextHref ? (
          <Link href={nextHref} className={NEXT_BUTTON}>
            Next
          </Link>
        ) : (
          <button
            type="button"
            disabled
            title="Last position in this book"
            className={`${NEXT_BUTTON} cursor-not-allowed opacity-40`}
          >
            Next
          </button>
        )}
      </div>
    </div>
  );
}

function WrongCross({
  square,
  orientation,
}: {
  square: string;
  orientation: "white" | "black";
}) {
  const file = square.charCodeAt(0) - "a".charCodeAt(0); // 0..7
  const rank = Number(square[1]); // 1..8
  const col = orientation === "white" ? file : 7 - file;
  const row = orientation === "white" ? 8 - rank : rank - 1;

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute flex items-center justify-center"
      style={{
        left: `${col * 12.5}%`,
        top: `${row * 12.5}%`,
        width: "12.5%",
        height: "12.5%",
      }}
    >
      <svg viewBox="0 0 100 100" className="h-3/4 w-3/4 drop-shadow">
        <circle cx="50" cy="50" r="46" fill="#dc2626" />
        <path
          d="M32 32 L68 68 M68 32 L32 68"
          stroke="white"
          strokeWidth="12"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
