import { useCallback, useRef, useState } from "react";

/**
 * useSubmitGuard
 * ----------------
 * Prevents duplicate/double-click submissions for any async action (form
 * submit, button click, API call). Guarantees that only the FIRST invocation
 * runs until it finishes — every click that happens while it's still in
 * flight is silently ignored, no matter how fast the user clicks.
 *
 * A plain `useState`-based `loading` flag is not enough on its own: React
 * batches state updates, so two rapid clicks can both read `loading === false`
 * before the first render commits. This hook closes that gap with a
 * synchronous ref lock that is set/cleared immediately, in addition to a
 * `pending` state value you can use to disable buttons and show spinners.
 *
 * Usage:
 *   const [submitting, guard] = useSubmitGuard();
 *   const handleSubmit = guard(async (e) => {
 *     e.preventDefault();
 *     await api.post(...);
 *   });
 *   <button disabled={submitting} onClick={handleSubmit}>Submit</button>
 */
export function useSubmitGuard() {
  const lockRef = useRef(false);
  const [pending, setPending] = useState(false);

  const guard = useCallback((fn) => {
    return async (...args) => {
      if (lockRef.current) return undefined;
      lockRef.current = true;
      setPending(true);
      try {
        return await fn(...args);
      } finally {
        lockRef.current = false;
        setPending(false);
      }
    };
  }, []);

  return [pending, guard];
}

/**
 * useKeyedSubmitGuard
 * --------------------
 * Same guarantee as `useSubmitGuard`, but scoped per-key — useful for tables
 * where each row has its own independent action (e.g. "Delete" on row A
 * shouldn't be blocked by an in-flight request for row B, but rapid double
 * clicks on row A's own button must still only fire once).
 *
 * Usage:
 *   const [pendingIds, guard] = useKeyedSubmitGuard();
 *   <button disabled={pendingIds.has(room.id)} onClick={guard(room.id, () => deleteRoom(room.id))}>
 */
export function useKeyedSubmitGuard() {
  const lockRef = useRef(new Set());
  const [pendingIds, setPendingIds] = useState(() => new Set());

  const guard = useCallback((key, fn) => {
    return async (...args) => {
      if (lockRef.current.has(key)) return undefined;
      lockRef.current.add(key);
      setPendingIds((prev) => new Set(prev).add(key));
      try {
        return await fn(...args);
      } finally {
        lockRef.current.delete(key);
        setPendingIds((prev) => {
          const next = new Set(prev);
          next.delete(key);
          return next;
        });
      }
    };
  }, []);

  return [pendingIds, guard];
}

export default useSubmitGuard;
