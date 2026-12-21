import type { ConditionalStore } from './experiment.ts';

type Operation = 'get' | 'create' | 'transition' | 'delete';
type Timing = { event: 'gd02_storage_start'; operation: Operation } | { event: 'gd02_storage_duration'; operation: Operation; durationMs: number };

/** Diagnostic timings contain no key, record, context, or error contents. */
export function withStorageTiming(store: ConditionalStore, log: (event: Timing) => void, now: () => number = () => performance.now()): ConditionalStore {
  async function timed<T>(operation: Operation, run: () => Promise<T>): Promise<T> {
    const start = now();
    // Diagnostics must not affect the storage operation if logging is unavailable.
    try { log({ event: 'gd02_storage_start', operation }); } catch { /* Diagnostic only. */ }
    try { return await run(); }
    finally {
      // An unavailable diagnostic sink must not turn a completed write into an ambiguous failure.
      try { log({ event: 'gd02_storage_duration', operation, durationMs: Math.max(0, now() - start) }); } catch { /* Diagnostic only. */ }
    }
  }
  return {
    get: key => timed('get', () => store.get(key)),
    createIfAbsent: (key, value) => timed('create', () => store.createIfAbsent(key, value)),
    transition: (key, expected, next) => timed('transition', () => store.transition(key, expected, next)),
    deleteIfCurrent: (key, expected) => timed('delete', () => store.deleteIfCurrent(key, expected)),
  };
}
