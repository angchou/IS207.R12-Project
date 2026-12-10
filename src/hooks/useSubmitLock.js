import { useCallback, useRef, useState } from "react";

/**
 * Synchronous ref-backed submit lock to prevent 0ms double-clicks and concurrent
 * duplicate async submissions before React re-renders.
 */
export function useSubmitLock() {
  const lockRef = useRef(false);
  const keyLocksRef = useRef(new Set());
  const [pending, setPending] = useState(false);
  const [pendingKeys, setPendingKeys] = useState({});

  const run = useCallback(async (asyncFn) => {
    if (lockRef.current) return undefined;
    lockRef.current = true;
    setPending(true);
    try {
      return await asyncFn();
    } finally {
      lockRef.current = false;
      setPending(false);
    }
  }, []);

  const runKey = useCallback(async (key, asyncFn) => {
    const normalizedKey = String(key);
    if (keyLocksRef.current.has(normalizedKey)) return undefined;
    keyLocksRef.current.add(normalizedKey);
    setPendingKeys((prev) => ({ ...prev, [normalizedKey]: true }));
    try {
      return await asyncFn();
    } finally {
      keyLocksRef.current.delete(normalizedKey);
      setPendingKeys((prev) => {
        if (!prev[normalizedKey]) return prev;
        const next = { ...prev };
        delete next[normalizedKey];
        return next;
      });
    }
  }, []);

  const isKeyPending = useCallback(
    (key) => Boolean(pendingKeys[String(key)]),
    [pendingKeys],
  );

  return {
    pending,
    isKeyPending,
    run,
    runKey,
  };
}
