"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Chess } from "chess.js";
import { Chessboard, type PieceDropHandlerArgs } from "react-chessboard";
import { boardTheme } from "@/lib/board";
import { PRIMARY } from "../ui";
import { useTapToMove } from "../useTapToMove";
import { beginAttempt, checkMove, type CheckMoveResult } from "./actions";

type Status = "starting" | "playing" | "checking" | "wrong" | "error" | "solved";

const WRONG_FLASH_MS = 700;
const REPLY_DELAY_MS = 400;

const STATUS_TEXT: Record<Status, string> = {
  starting: "Loading…",
  playing: "Your move",
  checking: "Checking…",
  wrong: "Not the move. Try again.",
  error: "Couldn't check that move. Try again.",
  solved: "Solved!",
};

function solvedText(mistakes: number): string {
  if (mistakes === 0) return "Solved!";
  return `Solved with ${mistakes} mistake${mistakes === 1 ? "" : "s"}.`;
}

// The status pill's colours.
const PILL: Record<"neutral" | "bad" | "good", string> = {
  neutral: "bg-card text-ink/80 ring-line",
  bad: "bg-danger-soft text-danger ring-danger/30",
  good: "bg-leaf-soft text-leaf ring-leaf/30 font-semibold",
};

type Props = {
  positionId: string;
  fen: string;
  nextHref: string | null;
  cycleNumber: number;
};

export default function TrainingBoard({ positionId, fen, nextHref, cycleNumber }: Props) {
  const gameRef = useRef(new Chess(fen));
  const movesRef = useRef<string[]>([]);
  const attemptIdRef = useRef<string | null>(null); // from beginAttempt
  const begunRef = useRef(false); // begin only once, even when React runs effects twice
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const [position, setPosition] = useState(fen);
  const [status, setStatus] = useState<Status>("starting");
  const [startFailed, setStartFailed] = useState(false);
  const [wrongSquare, setWrongSquare] = useState<string | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [cycleDone, setCycleDone] = useState(false);

  // Face the board toward the side to move at the start.
  const boardOrientation = fen.split(" ")[1] === "b" ? "black" : "white";

  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach(clearTimeout);
  }, []);

  // Start the clock as soon as the position is on screen.
  useEffect(() => {
    if (begunRef.current) return;
    begunRef.current = true;
    beginAttempt(positionId)
      .catch(() => ({ error: true }) as const)
      .then((result) => {
        if ("attemptId" in result) {
          attemptIdRef.current = result.attemptId;
          setStatus("playing");
        } else {
          setStartFailed(true);
        }
      });
  }, [positionId]);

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
    let result: CheckMoveResult;
    try {
      result = await checkMove(positionId, movesRef.current, attemptIdRef.current ?? "");
    } catch {
      result = { result: "error" };
    }

    if (result.result !== "error") setMistakes(result.mistakes);

    if (result.result !== "correct") {
      // Wrong move: red cross, then take it back. Error: just take it back.
      setStatus(result.result);
      if (result.result === "wrong") setWrongSquare(targetSquare);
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
    if (result.cycleDone) setCycleDone(true);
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

  // A move by drag or by tap. Returns false if it isn't legal.
  function tryMove(from: string, to: string): boolean {
    if (status !== "playing") return false;

    // Find the legal move; auto-promote to a queen.
    const move = gameRef.current
      .moves({ verbose: true })
      .find(
        (m) =>
          m.from === from && m.to === to && (!m.promotion || m.promotion === "q"),
      );
    if (!move) return false;

    playUci(move.lan);
    submit(to);
    return true;
  }

  const tap = useTapToMove({
    fen: position,
    enabled: status === "playing",
    onMove: tryMove,
  });

  function onPieceDrop({ sourceSquare, targetSquare }: PieceDropHandlerArgs) {
    return targetSquare ? tryMove(sourceSquare, targetSquare) : false;
  }

  return (
    <div className="w-full">
      <div className="relative">
        <Chessboard
          options={{
            ...boardTheme,
            position,
            boardOrientation,
            onPieceDrop,
            onPieceDrag: tap.clearSelection,
            onSquareClick: tap.onSquareClick,
            squareStyles: tap.squareStyles,
            allowDragging: status === "playing",
            // A tap that wobbles a few pixels is still a tap, not a drag.
            dragActivationDistance: 6,
          }}
        />
        {wrongSquare && (
          <WrongCross square={wrongSquare} orientation={boardOrientation} />
        )}
      </div>

      <div className="mt-5 flex items-center justify-between gap-4">
        {startFailed ? (
          <p className={`rounded-full px-4 py-1.5 text-sm ring-1 ${PILL.bad}`}>
            Couldn&apos;t start this position. Reload the page.
          </p>
        ) : (
          <p
            role="status"
            className={`rounded-full px-4 py-1.5 text-sm ring-1 ${
              status === "wrong" || status === "error"
                ? PILL.bad
                : status === "solved"
                  ? PILL.good
                  : PILL.neutral
            }`}
          >
            {status === "solved" ? solvedText(mistakes) : STATUS_TEXT[status]}
            {status === "solved" && cycleDone && ` Cycle ${cycleNumber} complete!`}
            {status === "solved" && !cycleDone && !nextHref && " Last position in this book."}
          </p>
        )}
        <Link
          href={nextHref && !cycleDone ? nextHref : "/profile"}
          className={`${PRIMARY} shrink-0`}
        >
          {nextHref && !cycleDone ? "Next" : "Back to books"}
        </Link>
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
