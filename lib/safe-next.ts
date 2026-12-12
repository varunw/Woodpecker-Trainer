// Where to go after signing in. Only paths on this site are allowed, so a
// crafted link like /login?next=//evil.com can't send users elsewhere.
export function safeNext(value: unknown, fallback = "/profile"): string {
  return typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.startsWith("/\\")
    ? value
    : fallback;
}
