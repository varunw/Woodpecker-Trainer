"use client";

import { Chessboard } from "react-chessboard";
import { miniBoardTheme } from "@/lib/board";

// Small read-only board for position lists.
export default function MiniBoard({ id, fen }: { id: string; fen: string }) {
  return (
    <div className="w-24 shrink-0">
      <Chessboard
        options={{
          ...miniBoardTheme,
          id: `mini-${id}`,
          position: fen,
          boardOrientation: fen.split(" ")[1] === "b" ? "black" : "white",
          allowDragging: false,
          showNotation: false,
          showAnimations: false,
        }}
      />
    </div>
  );
}
