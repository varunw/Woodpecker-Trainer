// One password rule for every form that sets a password.

export const MIN_PASSWORD = 8;

export function passwordProblem(password: string): string | null {
  return password.length < MIN_PASSWORD
    ? `Password must be at least ${MIN_PASSWORD} characters.`
    : null;
}
