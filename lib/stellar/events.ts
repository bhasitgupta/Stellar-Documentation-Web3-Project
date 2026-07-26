// ═══════════════════════════════════════════════════════════════
// Contract Event Polling & Real-Time Feed
// ═══════════════════════════════════════════════════════════════

import * as StellarSdk from "@stellar/stellar-sdk";
import { STELLAR_CONFIG, CONTRACT_ID, CONTRACT_EVENTS } from "./config";
import { getRpcServer } from "./client";
import { EventType, type ActivityEvent } from "@/types";

const { rpc: SorobanRpc } = StellarSdk;

/**
 * Fetch contract events from the Soroban RPC.
 * Uses getEvents with startLedger for pagination.
 */
export async function fetchContractEvents(
  startLedger?: number,
  limit: number = 20
): Promise<{ events: ActivityEvent[]; latestLedger: number }> {
  const server = getRpcServer();

  try {
    // Get the latest ledger if no start is provided
    let ledgerStart = startLedger;
    if (!ledgerStart) {
      const latestLedger = await server.getLatestLedger();
      // Look back ~1000 ledgers (~83 minutes)
      ledgerStart = Math.max(1, latestLedger.sequence - 1000);
    }

    const response = await server.getEvents({
      startLedger: ledgerStart,
      filters: [
        {
          type: "contract",
          contractIds: [CONTRACT_ID],
        },
      ],
      limit,
    });

    const events: ActivityEvent[] = response.events.map((event, index) => {
      const eventType = parseEventType(event);
      const walletAddress = parseEventAddress(event);

      return {
        id: `${event.id}-${index}`,
        type: eventType,
        walletAddress,
        timestamp: Math.floor(Date.now() / 1000), // Approximate, real timestamp from ledger
        transactionHash: event.id.split("-")[0] || event.id,
        passportId: parseEventPassportId(event),
        details: parseEventDetails(event),
      };
    });

    return {
      events,
      latestLedger: response.latestLedger,
    };
  } catch (error) {
    console.error("Failed to fetch contract events:", error);
    return { events: [], latestLedger: startLedger || 0 };
  }
}

/**
 * Parse the event type from a raw Soroban event.
 */
function parseEventType(event: StellarSdk.rpc.Api.EventResponse): EventType {
  try {
    const topics = event.topic;
    if (topics && topics.length > 0) {
      const topicValue = StellarSdk.scValToNative(topics[0]);
      const topicStr =
        typeof topicValue === "string"
          ? topicValue
          : String(topicValue);

      switch (topicStr) {
        case CONTRACT_EVENTS.REGISTER:
          return EventType.PassportCreated;
        case CONTRACT_EVENTS.VERIFY:
          return EventType.VerificationRequested;
        case CONTRACT_EVENTS.VERSION:
          return EventType.NewVersionCreated;
        case CONTRACT_EVENTS.REVOKE:
          return EventType.DocumentRevoked;
        case CONTRACT_EVENTS.EXPIRE:
          return EventType.DocumentUpdated;
        case CONTRACT_EVENTS.INIT:
          return EventType.OwnershipVerified;
        default:
          return EventType.OwnershipVerified;
      }
    }
  } catch {
    // Fallback
  }
  return EventType.OwnershipVerified;
}

/**
 * Parse the wallet address from event topics.
 */
function parseEventAddress(
  event: StellarSdk.rpc.Api.EventResponse
): string {
  try {
    const topics = event.topic;
    if (topics && topics.length > 1) {
      const addressValue = StellarSdk.scValToNative(topics[1]);
      if (typeof addressValue === "string" && addressValue.startsWith("G")) {
        return addressValue;
      }
    }
  } catch {
    // Fallback
  }
  return "Unknown";
}

/**
 * Parse the passport ID from event value.
 */
function parseEventPassportId(
  event: StellarSdk.rpc.Api.EventResponse
): number | undefined {
  try {
    const value = event.value;
    if (value) {
      const native = StellarSdk.scValToNative(value);
      if (typeof native === "number" || typeof native === "bigint") {
        return Number(native);
      }
      if (Array.isArray(native) && native.length > 0) {
        return Number(native[0]);
      }
      if (native && typeof native === "object" && "passport_id" in native) {
        return Number((native as Record<string, unknown>).passport_id);
      }
    }
  } catch {
    // Fallback
  }
  return undefined;
}

/**
 * Parse human-readable event details.
 */
function parseEventDetails(
  event: StellarSdk.rpc.Api.EventResponse
): string {
  try {
    const value = event.value;
    if (value) {
      const native = StellarSdk.scValToNative(value);
      return JSON.stringify(native);
    }
  } catch {
    // Fallback
  }
  return "";
}

/**
 * Create a polling interval for real-time events.
 * Returns a cleanup function.
 */
export function startEventPolling(
  onEvents: (events: ActivityEvent[]) => void,
  intervalMs: number = 10000
): () => void {
  let latestLedger: number | undefined;
  let isPolling = false;

  const poll = async () => {
    if (isPolling) return;
    isPolling = true;

    try {
      const result = await fetchContractEvents(latestLedger, 10);
      if (result.events.length > 0) {
        onEvents(result.events);
      }
      latestLedger = result.latestLedger;
    } catch (error) {
      console.error("Event polling error:", error);
    } finally {
      isPolling = false;
    }
  };

  // Initial fetch
  poll();

  const intervalId = setInterval(poll, intervalMs);

  return () => clearInterval(intervalId);
}

/**
 * Get event type display info.
 */
export function getEventDisplayInfo(type: EventType): {
  label: string;
  color: string;
  emoji: string;
} {
  switch (type) {
    case EventType.PassportCreated:
      return { label: "Passport Created", color: "text-emerald-400", emoji: "🛡️" };
    case EventType.VerificationRequested:
      return { label: "Verification Requested", color: "text-blue-400", emoji: "🔍" };
    case EventType.VerificationPassed:
      return { label: "Verification Passed", color: "text-emerald-400", emoji: "✅" };
    case EventType.VerificationFailed:
      return { label: "Verification Failed", color: "text-red-400", emoji: "❌" };
    case EventType.DocumentUpdated:
      return { label: "Document Updated", color: "text-cyan-400", emoji: "📝" };
    case EventType.DocumentRevoked:
      return { label: "Document Revoked", color: "text-red-400", emoji: "🚫" };
    case EventType.NewVersionCreated:
      return { label: "New Version", color: "text-purple-400", emoji: "📋" };
    case EventType.OwnershipVerified:
      return { label: "Ownership Verified", color: "text-amber-400", emoji: "👤" };
    default:
      return { label: "Event", color: "text-zinc-400", emoji: "📡" };
  }
}
