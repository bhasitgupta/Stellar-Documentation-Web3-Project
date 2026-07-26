// ═══════════════════════════════════════════════════════════════
// useEvents Hook — Real-time event polling
// ═══════════════════════════════════════════════════════════════

"use client";

import { useEffect, useCallback, useRef } from "react";
import { useEventStore } from "@/lib/stores/event-store";
import { startEventPolling } from "@/lib/stellar/events";

export function useEvents(autoStart: boolean = true, intervalMs: number = 10000) {
  const { events, isPolling, addEvents, setPolling } = useEventStore();
  const cleanupRef = useRef<(() => void) | null>(null);

  const start = useCallback(() => {
    if (cleanupRef.current) return; // Already polling

    setPolling(true);
    cleanupRef.current = startEventPolling((newEvents) => {
      addEvents(newEvents);
    }, intervalMs);
  }, [addEvents, setPolling, intervalMs]);

  const stop = useCallback(() => {
    if (cleanupRef.current) {
      cleanupRef.current();
      cleanupRef.current = null;
    }
    setPolling(false);
  }, [setPolling]);

  useEffect(() => {
    if (autoStart) {
      start();
    }
    return () => {
      if (cleanupRef.current) {
        cleanupRef.current();
        cleanupRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart]);

  return {
    events,
    isPolling,
    start,
    stop,
  };
}
