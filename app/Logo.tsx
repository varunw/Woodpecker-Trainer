// Walnut badge with a knight, plus the app name in the serif font.
// The same drawing is app/icon.svg (the browser tab icon).
export function KnightBadge({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={className}>
      <rect width="64" height="64" rx="14" className="fill-wood" />
      <path
        className="fill-on-wood"
        d="M20 49 L20 46 C20 40 27 37 30 33 C27 34 22 35 18 34 C15 33 14 30 16 28 L26 18 L27 11 L31 15.5 C40 16 47 24 47 36 C47 42 45 45 46 49 Z"
      />
      <rect x="16" y="49" width="32" height="5" rx="2" className="fill-on-wood" />
      <circle cx="25" cy="24" r="1.8" className="fill-wood" />
    </svg>
  );
}

export default function Logo() {
  return (
    <span className="flex items-center gap-2">
      <KnightBadge />
      <span className="font-serif text-lg font-semibold tracking-tight text-ink">
        Woodpecker<span className="hidden text-wood sm:inline"> Trainer</span>
      </span>
    </span>
  );
}
