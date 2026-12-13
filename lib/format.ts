// Display helpers shared by pages.

// 45_000 -> "45s", 1_100_000 -> "18m 20s", 3_900_000 -> "1h 5m", 2 days -> "2d 0h".
export function formatDuration(ms: number): string {
  const s = Math.round(ms / 1000);
  const units: [string, number][] = [
    ["d", Math.floor(s / 86400)],
    ["h", Math.floor(s / 3600) % 24],
    ["m", Math.floor(s / 60) % 60],
    ["s", s % 60],
  ];
  const first = units.findIndex(([, n]) => n > 0);
  if (first === -1) return "0s";
  return units
    .slice(first, first + 2)
    .map(([unit, n]) => `${n}${unit}`)
    .join(" ");
}

// Compared with the previous cycle: "33% faster", "12% slower", "same".
export function speedChange(previousMs: number, currentMs: number): string {
  if (previousMs <= 0) return "";
  const pct = Math.round(((previousMs - currentMs) / previousMs) * 100);
  if (pct === 0) return "same";
  return pct > 0 ? `${pct}% faster` : `${-pct}% slower`;
}
