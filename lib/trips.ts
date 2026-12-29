import { SessionExpired } from "./accounts";

export type Draft = {
  destination: string;
  start: string;
  end: string;
  mode: "solo" | "group";
  notes: string;
};
export type Trip = Draft & { id: string; published: boolean; completed: Task[] };
type Page = { results: Trip[]; count: number; next: string | null };

async function request<T>(suffix: string, method: "GET" | "POST" | "PATCH" | "DELETE", body?: object) {
  const init: RequestInit = {
    credentials: "same-origin", redirect: "error", cache: "no-store",
    signal: AbortSignal.timeout(suffix === "/assistant" ? 29000 : 15000),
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
  if (response.status === 204) return undefined as T;
  if (response.status === 503) throw new Error("The local AI is offline. You can still explore the guides below.");
  if (response.status === 400) throw new Error("Check your destination and trip dates.");
  if (response.status === 429) throw new Error("Please wait a minute before trying again.");
  if (!response.ok) throw new Error("Could not load or save this trip. Refresh and try again.");
  return await response.json() as T;
}

export function listTrips(page: number, upcoming=false) {
  return request<Page>("?page=" + page + (upcoming ? "&upcoming=1" : ""), "GET");
}

export function saveTrip(fields: Draft, id?: string) {
  return request<Trip>(id ? "/" + id : "", id ? "PATCH" : "POST", fields);
}

export function convertPoll(id: string, name: string) {
  return request<Trip>("/from-poll/" + id, "POST", {confirm: name});
}

export type Feed = {
  groups: {theme:string; month:string}[];
  reviews: {theme:string; rating:number}[];
  badges: string[];
};
export function cityFeed(place: string) {
  return request<Feed>("/discover?city=" + encodeURIComponent(place), "GET");
}
export function publish(trip: string, theme: string, rating: number, remove: boolean) {
  return request("/discover", remove ? "DELETE" : "POST", {trip, theme, rating});
}
export function askPlanner(destination: string, question: string, previous: string[]) {
  return request<{reply:string}>("/assistant", "POST", {destination, question, previous});
}

type Fare = {state: "unconfigured" | "empty" | "unavailable"} |
  {state:"cached"; usd:number; departure:string; checked:string};

export function checkFare(origin:string,destination:string) {
  return request<Fare>("/fares?"+new URLSearchParams({origin,destination}), "GET");
}

export const tasks = {transport:"Transport", stay:"Accommodation", activities:"Activities", payments:"Payments"};
export type Task = keyof typeof tasks;
export function updateProgress(id:string, completed:Task[]) {
  return request<Trip>("/"+id, "PATCH", {completed});
}

export function countdown(trip:Trip) {
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = (Date.parse(trip.start)-today)/86400000;
  if (Date.parse(trip.end)<today) return "Completed";
  if (days<0) return "Underway";
  return days===0?"Leaving today":days===1?"Leaving tomorrow":days+" days to go";
}
