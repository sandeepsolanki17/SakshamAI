// Minimal typed event bus the simulator uses to notify the app of live changes
// (new alerts, data ticks) without coupling to React or the query cache directly.
import type { AlertEvent } from '@/types';

type Events = {
  alert: AlertEvent;
  tick: { keys: string[] };
};

type Handler<K extends keyof Events> = (payload: Events[K]) => void;

const handlers: { [K in keyof Events]: Set<Handler<K>> } = {
  alert: new Set(),
  tick: new Set(),
};

export function on<K extends keyof Events>(event: K, fn: Handler<K>): () => void {
  handlers[event].add(fn);
  return () => handlers[event].delete(fn);
}

export function emit<K extends keyof Events>(event: K, payload: Events[K]): void {
  handlers[event].forEach((fn) => fn(payload));
}
