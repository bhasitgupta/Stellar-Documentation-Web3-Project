"use client";

import { useEvents } from "@/hooks/use-events";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { getEventDisplayInfo } from "@/lib/stellar/events";
import { truncateAddress, formatRelativeTime, getExplorerUrl } from "@/lib/utils";
import { Activity, Radio, ExternalLink, RefreshCw, Loader2 } from "lucide-react";
import Link from "next/link";

export default function ActivityPage() {
  const { events, isPolling, start, stop } = useEvents(true, 8000);

  return (
    <div className="container py-10 max-w-3xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
            <Activity className="h-8 w-8 text-primary" />
            Activity Feed
          </h1>
          <p className="text-muted-foreground">
            Real-time blockchain events from the AI Trust Passport contract.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs ${
            isPolling
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
              : "border-border text-muted-foreground"
          }`}>
            {isPolling ? (
              <>
                <Radio className="h-3 w-3 animate-pulse" />
                Live
              </>
            ) : (
              "Paused"
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={isPolling ? stop : start}
          >
            {isPolling ? "Pause" : "Resume"}
          </Button>
        </div>
      </div>

      {events.length === 0 ? (
        <Card className="glass-card">
          <CardContent className="p-12 text-center">
            <Activity className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="font-semibold text-lg mb-2">No Events Yet</h3>
            <p className="text-muted-foreground">
              {isPolling
                ? "Listening for contract events... Register or verify a document to see activity."
                : "Event polling is paused. Click Resume to start listening."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {events.map((event) => {
            const display = getEventDisplayInfo(event.type);
            return (
              <Card key={event.id} className="glass-card glass-hover">
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <div className="text-2xl">{display.emoji}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`font-medium text-sm ${display.color}`}>
                          {display.label}
                        </span>
                        {event.passportId && (
                          <Link href={`/passport/${event.passportId}`}>
                            <Badge variant="outline" className="text-[10px] hover:text-primary cursor-pointer">
                              #{event.passportId}
                            </Badge>
                          </Link>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="font-mono">
                          {truncateAddress(event.walletAddress, 6)}
                        </span>
                        <span>{formatRelativeTime(event.timestamp)}</span>
                        <a
                          href={getExplorerUrl(event.transactionHash)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-primary transition-colors inline-flex items-center gap-1"
                        >
                          Tx <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
