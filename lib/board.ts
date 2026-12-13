import type { CSSProperties } from "react";

// Board look shared by every chessboard: cream and forest-green squares.
export const BOARD_COLORS = {
  light: "#f0e6cf",
  dark: "#7d9a5e",
};

export const BOARD_STYLE: CSSProperties = {
  borderRadius: "12px",
  overflow: "hidden",
  boxShadow: "0 2px 4px rgba(60,40,20,0.12), 0 12px 32px rgba(60,40,20,0.18)",
};

// Spread into react-chessboard's `options`.
export const boardTheme = {
  boardStyle: BOARD_STYLE,
  lightSquareStyle: { backgroundColor: BOARD_COLORS.light },
  darkSquareStyle: { backgroundColor: BOARD_COLORS.dark },
  lightSquareNotationStyle: { color: BOARD_COLORS.dark, fontWeight: 600 },
  darkSquareNotationStyle: { color: BOARD_COLORS.light, fontWeight: 600 },
};

// Small boards: square corners would look sharp, so keep a smaller radius.
export const miniBoardTheme = {
  ...boardTheme,
  boardStyle: { borderRadius: "6px", overflow: "hidden" },
};
