import { SessionExpired } from "./accounts";

export type Draft = {
  destination: string;
  start: string;
  end: string;
  mode: "solo" | "group";
  notes: string;
};
export type Trip = Draft & { id: string };
type Page = { results: Trip[]; count: number; next: string | null };

async function request<T>(suffix: string, method: "GET" | "POST" | "PATCH", body?: object) {
  const init: RequestInit = {
    credentials: "same-origin", redirect: "error", cache: "no-store",
    signal: AbortSignal.timeout(15000),
  };
  if (body) {
    const csrf = await fetch("/api/v1/auth/csrf", init);
    if (!csrf.ok) throw new Error("Could not connect. Try again.");
    const {csrfToken} = await csrf.json();
    if (typeof csrfToken !== "string") throw new Error("Refresh and try again.");
    init.headers = {"Content-Type": "application/json", "X-CSRFToken": csrfToken};
    init.body = JSON.stringify(body);
  }
  const response = await fetch("/api/v1/trips" + suffix, {...init, method});
  if ([401, 403].includes(response.status)) throw new SessionExpired("Sign in to see your private trips.");
  if (response.status === 409) throw new Error("Voting changed or closed. Refresh the results before creating a trip.");
  if (response.status === 400) throw new Error("Check your destination and trip dates.");
  if (response.status === 429) throw new Error("Please wait a minute before trying again.");
  if (!response.ok) throw new Error("Could not load or save this trip. Refresh and try again.");
  return await response.json() as T;
}

export function listTrips(page: number) {
  return request<Page>("?page=" + page, "GET");
}

export function saveTrip(fields: Draft, id?: string) {
  return request<Trip>(id ? "/" + id : "", id ? "PATCH" : "POST", fields);
}

export function convertPoll(id: string, name: string) {
  return request<Trip>("/from-poll/" + id, "POST", {confirm: name});
}
