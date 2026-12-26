"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { seed, type State, type Trip } from "../lib/model";
const KEY = "gather-demo-v1";
type Store = {
  state: State;
  ready: boolean;
  update: (fn: (s: State) => State) => void;
  tripUpdate: (id: string, fn: (t: Trip) => Trip) => void;
  reset: () => void;
};
const Context = createContext<Store | null>(null);
// Keep the server and first hydration render identical.
const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

function readDemo(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const value = JSON.parse(raw);
      if (
        Array.isArray(value.trips) &&
        Array.isArray(value.threads) &&
        Array.isArray(value.notices) &&
        typeof value.profile?.name === "string"
      )
        return value;
    }
  } catch {
    // Browser storage can be unavailable or contain malformed JSON.
  }
  return seed;
}

export function GatherProvider({ children }: { children: ReactNode }) {
  const ready = useSyncExternalStore(subscribe, clientReady, serverReady);
  const [stored, setState] = useState<State>(readDemo);
  const state = ready ? stored : seed;
  const [saveFailed, setSaveFailed] = useState(false);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      queueMicrotask(() => setSaveFailed(true));
    }
  }, [state, ready]);
  const update = useCallback((fn: (s: State) => State) => setState(fn), []);
  const tripUpdate = useCallback(
    (id: string, fn: (t: Trip) => Trip) =>
      setState((s) => ({
        ...s,
        trips: s.trips.map((t) => (t.id === id ? fn(t) : t)),
      })),
    [],
  );
  return (
    <Context.Provider
      value={{ state, ready, update, tripUpdate, reset: () => setState(seed) }}
    >
      {saveFailed && (
        <p role="alert">Browser storage unavailable. Changes may be lost on reload.</p>
      )}
      {children}
    </Context.Provider>
  );
}
export function useGather() {
  const ctx = useContext(Context);
  if (!ctx) throw Error("GatherProvider missing");
  return ctx;
}
