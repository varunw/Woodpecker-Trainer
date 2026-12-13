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

// "today", "yesterday", "3 days ago", "5 weeks ago", by calendar day.
export function timeAgo(date: Date, now: Date = new Date()): string {
  const day = (d: Date) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
  const days = day(now) - day(date);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.floor(days / 7)} weeks ago`;
  return `${Math.floor(days / 30)} months ago`;
}

export function daysSince(date: Date, now: Date = new Date()): number {
  return Math.floor((now.getTime() - date.getTime()) / 86400000);
}
