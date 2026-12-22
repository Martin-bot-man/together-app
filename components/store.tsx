"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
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
export function GatherProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(seed);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const value = JSON.parse(raw);
        if (
          Array.isArray(value.trips) &&
          Array.isArray(value.threads) &&
          Array.isArray(value.notices) &&
          value.profile
        )
          setState(value);
      }
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
      } catch {}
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
      {children}
    </Context.Provider>
  );
}
export function useGather() {
  const ctx = useContext(Context);
  if (!ctx) throw Error("GatherProvider missing");
  return ctx;
}
