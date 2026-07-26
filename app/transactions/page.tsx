"use client";

import { useTransactions } from "@/hooks/use-transactions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { TransactionStatus } from "@/types";
import { formatTimestamp, truncateHash } from "@/lib/utils";
import {
  Clock, CheckCircle2, XCircle, Loader2, ExternalLink,
  Trash2, Receipt
} from "lucide-react";
import Link from "next/link";

const STATUS_CONFIG: Record<TransactionStatus, { icon: React.ElementType; color: string; label: string }> = {
  [TransactionStatus.Pending]: {
    icon: Loader2,
    color: "text-amber-400",
    label: "Pending",
  },
  [TransactionStatus.Confirmed]: {
    icon: CheckCircle2,
    color: "text-emerald-400",
    label: "Confirmed",
  },
  [TransactionStatus.Failed]: {
    icon: XCircle,
    color: "text-red-400",
    label: "Failed",
  },
};

export default function TransactionsPage() {
  const { transactions, clearTransactions } = useTransactions();

  return (
    <div className="container py-10 max-w-3xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
            <Receipt className="h-8 w-8 text-primary" />
            Transactions
          </h1>
          <p className="text-muted-foreground">
            All your smart contract interactions and their statuses.
          </p>
        </div>
        {transactions.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={clearTransactions}
          >
            <Trash2 className="h-4 w-4" />
            Clear
          </Button>
        )}
      </div>

      {transactions.length === 0 ? (
        <Card className="glass-card">
          <CardContent className="p-12 text-center">
            <Receipt className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="font-semibold text-lg mb-2">No Transactions Yet</h3>
            <p className="text-muted-foreground">
              Your contract interactions will appear here. Register or verify a
              document to create your first transaction.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {transactions.map((tx) => {
            const config = STATUS_CONFIG[tx.status];
            const Icon = config.icon;
            return (
              <Card key={tx.hash} className="glass-card glass-hover">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        tx.status === TransactionStatus.Confirmed
                          ? "bg-emerald-500/10"
                          : tx.status === TransactionStatus.Failed
                          ? "bg-red-500/10"
                          : "bg-amber-500/10"
                      }`}>
                        <Icon className={`h-5 w-5 ${config.color} ${
                          tx.status === TransactionStatus.Pending ? "animate-spin" : ""
                        }`} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm">{tx.type}</span>
                          <Badge
                            variant={
                              tx.status === TransactionStatus.Confirmed
                                ? "success"
                                : tx.status === TransactionStatus.Failed
                                ? "destructive"
                                : "warning"
                            }
                          >
                            {config.label}
                          </Badge>
                          {tx.passportId && (
                            <Link href={`/passport/${tx.passportId}`}>
                              <Badge variant="outline" className="text-[10px] hover:text-primary cursor-pointer">
                                #{tx.passportId}
                              </Badge>
                            </Link>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span className="font-mono">{truncateHash(tx.hash, 12)}</span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatTimestamp(tx.timestamp)}
                          </span>
                        </div>
                        {tx.error && (
                          <p className="text-xs text-red-400 mt-1">{tx.error}</p>
                        )}
                      </div>
                    </div>
                    {(() => {
                      const isLocalTx = tx.isLocal || tx.hash.startsWith("local_") || tx.hash.startsWith("0x");
                      return isLocalTx ? (
                        <Badge variant="outline" className="text-[10px] text-amber-400 border-amber-500/30 shrink-0" title="Simulated locally — not on-chain">
                          Local
                        </Badge>
                      ) : (
                        <a
                          href={tx.explorerUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-muted-foreground hover:text-primary transition-colors p-2"
                          title="View on Explorer"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      );
                    })()}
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
