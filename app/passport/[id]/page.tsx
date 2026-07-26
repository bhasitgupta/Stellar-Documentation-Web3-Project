"use client";

import { usePassportQuery, useVersionChainQuery, useRevokePassport } from "@/hooks/use-passport";
import { useWallet } from "@/hooks/use-wallet";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { DOCUMENT_TYPE_LABELS, AI_STATUS_LABELS, PASSPORT_STATUS_CONFIG } from "@/types";
import { truncateHash, truncateAddress, formatTimestamp, getExplorerUrl, getIpfsUrl, copyToClipboard, getDocTypeColor } from "@/lib/utils";
import { getAiStatusColor } from "@/lib/ai/detector";
import {
  Shield, Copy, ExternalLink, Eye, Clock, User, Hash, FileText,
  Globe, Cpu, GitBranch, AlertTriangle, XCircle, ArrowLeft, Loader2
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

export default function PassportDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const { id } = params;
  const passportId = parseInt(id, 10);
  const { address } = useWallet();
  const { data: passport, isLoading, error } = usePassportQuery(passportId);
  const { data: versionChain } = useVersionChainQuery(passportId);
  const revokeMutation = useRevokePassport();

  if (isLoading) {
    return (
      <div className="container py-10 max-w-3xl space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !passport) {
    return (
      <div className="container py-20">
        <div className="max-w-md mx-auto text-center glass-card rounded-2xl p-12">
          <AlertTriangle className="h-16 w-16 text-amber-400 mx-auto mb-6" />
          <h1 className="text-2xl font-bold mb-3">Passport Not Found</h1>
          <p className="text-muted-foreground mb-6">
            Passport #{passportId} could not be found on the blockchain.
          </p>
          <Link href="/dashboard">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const statusConfig = PASSPORT_STATUS_CONFIG[passport.status];
  const isOwner = address === passport.owner;
  const canRevoke = isOwner && passport.status === "Active";

  return (
    <div className="container py-10 max-w-3xl">
      {/* Back nav */}
      <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>

      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
            <Shield className="h-7 w-7 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              Passport #{passport.id}
              <Badge variant="outline" className={statusConfig?.color || ""}>
                {statusConfig?.label || passport.status}
              </Badge>
            </h1>
            <p className="text-sm text-muted-foreground">
              Version {passport.version} · Registered {formatTimestamp(passport.timestamp)}
            </p>
          </div>
        </div>
        {canRevoke && (
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              if (confirm("Are you sure you want to revoke this passport? This action cannot be undone.")) {
                revokeMutation.mutate(passport.id);
              }
            }}
            disabled={revokeMutation.isPending}
          >
            {revokeMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
            Revoke
          </Button>
        )}
      </div>

      {/* Metadata Grid */}
      <Card className="glass-card mb-6">
        <CardHeader>
          <CardTitle className="text-lg">Document Metadata</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* File Hash */}
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Hash className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">File Hash (SHA-256)</span>
              </div>
              <div className="flex items-center gap-2">
                <code className="text-xs font-mono break-all">{passport.fileHash}</code>
                <Button variant="ghost" size="icon" className="shrink-0 h-7 w-7" onClick={async () => {
                  const ok = await copyToClipboard(passport.fileHash);
                  if (ok) toast.success("Hash copied!");
                }}>
                  <Copy className="h-3 w-3" />
                </Button>
              </div>
            </div>

            {/* IPFS CID */}
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Globe className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">IPFS CID</span>
              </div>
              <div className="flex items-center gap-2">
                <code className="text-xs font-mono">{truncateHash(passport.ipfsCid, 12)}</code>
                <a href={getIpfsUrl(passport.ipfsCid)} target="_blank" rel="noopener noreferrer">
                  <Button variant="ghost" size="icon" className="h-7 w-7">
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                </a>
              </div>
            </div>

            {/* Owner */}
            <div>
              <div className="flex items-center gap-2 mb-1">
                <User className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Owner</span>
              </div>
              <div className="flex items-center gap-2">
                <code className="text-xs font-mono">{truncateAddress(passport.owner, 8)}</code>
                {isOwner && <Badge variant="purple" className="text-[10px]">You</Badge>}
              </div>
            </div>

            {/* Document Type */}
            <div>
              <div className="flex items-center gap-2 mb-1">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Document Type</span>
              </div>
              <Badge variant="outline" className={getDocTypeColor(passport.docType)}>
                {DOCUMENT_TYPE_LABELS[passport.docType] || passport.docType}
              </Badge>
            </div>

            {/* AI Status */}
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Cpu className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">AI Detection</span>
              </div>
              <Badge variant="outline" className={getAiStatusColor(passport.aiStatus)}>
                {AI_STATUS_LABELS[passport.aiStatus] || passport.aiStatus}
              </Badge>
            </div>

            {/* OCR Hash */}
            <div>
              <div className="flex items-center gap-2 mb-1">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">OCR Hash</span>
              </div>
              <code className="text-xs font-mono text-muted-foreground">
                {passport.ocrHash === "none" ? "N/A" : truncateHash(passport.ocrHash, 10)}
              </code>
            </div>

            {/* Verifications */}
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Eye className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Verification Count</span>
              </div>
              <p className="font-bold text-lg">{passport.verificationCount}</p>
            </div>

            {/* Last Verified */}
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Last Verified</span>
              </div>
              <p className="text-sm">
                {passport.lastVerified ? formatTimestamp(passport.lastVerified) : "Never"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Version History */}
      {versionChain && versionChain.length > 1 && (
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <GitBranch className="h-5 w-5 text-primary" />
              Version History
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {versionChain.map((version, i) => (
                <div key={version.id} className="relative">
                  {i < versionChain.length - 1 && (
                    <div className="absolute left-[19px] top-10 bottom-0 w-px bg-border" />
                  )}
                  <div className="flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                      version.id === passport.id
                        ? "bg-primary/10 border border-primary/30"
                        : "bg-secondary border border-border"
                    }`}>
                      <span className="text-xs font-bold">v{version.version}</span>
                    </div>
                    <div className="flex-1 pb-6">
                      <div className="flex items-center gap-2 mb-1">
                        <Link href={`/passport/${version.id}`} className="font-semibold hover:text-primary transition-colors">
                          Passport #{version.id}
                        </Link>
                        <Badge variant="outline" className={PASSPORT_STATUS_CONFIG[version.status]?.color || ""}>
                          {PASSPORT_STATUS_CONFIG[version.status]?.label || version.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground font-mono">{truncateHash(version.fileHash, 16)}</p>
                      <p className="text-xs text-muted-foreground mt-1">{formatTimestamp(version.timestamp)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
