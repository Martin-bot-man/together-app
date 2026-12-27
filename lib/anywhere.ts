export type Traveler = {
  origin: string; currency: string; budget: string;
  start: string; end: string; hours: string; stops: string;
};
export type Match = {
  name: string; total: string; longest: number; spread: number; maximum: string;
  stay: string; food: number; local: number; activities: number; journey: number;
  people: {
    origin: string; currency: string; cost: string; left: string; hours: number;
    stops: number; transport: number; reserve: string; usd: string;
  }[];
};
export type Result = {
  start: string; end: string; matches: Match[]; explanation: string; source: string; rates: Record<string, string>;
  excluded: { name: string; reasons: string[] }[];
};
export type Ballot = { choices: string[]; start: string; end: string; vote: string };
export type Poll = Omit<Ballot, "vote"> & {
  id: string; expires: string; closed: boolean; votes: Record<string, number>;
};

type Path = "swipes" | "compare" | "guest" | "polls" | `polls/${string}`;

export async function anywhere<T>(path: Path, body?: unknown): Promise<T> {
  const options: RequestInit = {
    cache: "no-store", credentials: "same-origin", redirect: "error",
    signal: AbortSignal.timeout(15000),
  };
  if (body) {
    const csrf = await fetch("/api/v1/auth/csrf", options);
    if (!csrf.ok) throw new Error("Connection unavailable. Try again.");
    const { csrfToken } = await csrf.json();
    if (typeof csrfToken !== "string") throw new Error("Refresh the page to continue.");
    options.method = "POST";
    options.headers = { "Content-Type": "application/json", "X-CSRFToken": csrfToken };
    options.body = JSON.stringify(body);
  }
  const response = await fetch("/api/v1/anywhere/" + path, options);
  if (path === "swipes" && !response.ok) {
    if (response.status === 404) throw new Error("This round is full, closed or expired. Ask the host for a new link.");
    if (response.status === 403) throw new Error("Refresh your session or reopen the invite to play.");
    if (response.status === 409) throw new Error("You already submitted your picks. Reopen the round to see the results.");
    if (response.status !== 429) throw new Error("Couldn’t update the round. Try again.");
  }
  if (response.status === 403) throw new Error("Sign in to manage polls. Open Account in a new tab to keep your search.");
  if (response.status === 404) throw new Error("This invitation is unavailable, expired or closed.");
  if (response.status === 409) throw new Error("This invitation has already been used.");
  if (response.status === 429) throw new Error("Too many requests. Wait a minute and try again.");
  if (response.status === 400) throw new Error(path === "compare"
    ? "Check your dates. Everyone needs enough nights in the same future window."
    : "Check the options. Each open poll allows up to eight invitations.");
  if (!response.ok) throw new Error("Travel estimates are temporarily unavailable.");
  return response.json();
}

export function failure(error: unknown) {
  return error instanceof Error && error.constructor === Error
    ? error.message : "Could not reach Gather. Please try again.";
}
