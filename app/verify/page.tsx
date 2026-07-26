"use client";

import { useRef, useCallback } from "react";
import { useVerification } from "@/hooks/use-verification";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { VerificationResult, VERIFICATION_RESULT_CONFIG, DOCUMENT_TYPE_LABELS, AI_STATUS_LABELS, PASSPORT_STATUS_CONFIG } from "@/types";
import { truncateHash, truncateAddress, formatTimestamp, getExplorerUrl, formatFileSize } from "@/lib/utils";
import { getAiStatusColor } from "@/lib/ai/detector";
import {
  Search, Upload, FileText, ShieldCheck, ShieldAlert, ShieldQuestion,
  ShieldOff, Loader2, X, CheckCircle2, XCircle, AlertTriangle,
  ExternalLink, Copy, Eye, Clock, User, Hash
} from "lucide-react";
import { toast } from "sonner";
import { copyToClipboard } from "@/lib/utils";
import Link from "next/link";

const RESULT_ICONS: Record<string, React.ElementType> = {
  [VerificationResult.Authentic]: ShieldCheck,
  [VerificationResult.Modified]: ShieldAlert,
  [VerificationResult.NotFound]: ShieldQuestion,
  [VerificationResult.Revoked]: ShieldOff,
  [VerificationResult.Duplicate]: ShieldAlert,
};

export default function VerifyPage() {
  const {
    file, hash, isHashing, hashProgress, isVerifying,
    result, passport, txHash, error, verify, setFile, reset,
  } = useVerification();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = useCallback(
    (f: File | null) => {
      if (f) {
        setFile(f);
      }
    },
    [setFile]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      const f = e.dataTransfer.files[0];
      if (f) handleFileSelect(f);
    },
    [handleFileSelect]
  );

  const resultConfig = result ? VERIFICATION_RESULT_CONFIG[result] : null;
  const ResultIcon = result ? RESULT_ICONS[result] || ShieldQuestion : ShieldQuestion;

  return (
    <div className="container py-10 max-w-3xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Verify Document</h1>
        <p className="text-muted-foreground">
          Upload any document to check its authenticity against the blockchain.
          No wallet required for basic verification.
        </p>
      </div>

      {/* Result Display */}
      {result && (
        <Card className={`mb-6 glass-card ${resultConfig?.bgColor || ""} border-2`}
          style={{ borderColor: resultConfig?.color ? undefined : "transparent" }}
        >
          <CardContent className="p-8 text-center">
            <div className={`w-20 h-20 rounded-full ${resultConfig?.bgColor || "bg-zinc-500/10"} flex items-center justify-center mx-auto mb-6`}>
              <ResultIcon className={`h-10 w-10 ${resultConfig?.color || "text-zinc-400"}`} />
            </div>
            <h2 className={`text-2xl font-bold mb-2 ${resultConfig?.color || ""}`}>
              {resultConfig?.label || "Unknown"}
            </h2>
            <p className="text-muted-foreground mb-6">
              {result === VerificationResult.Authentic &&
                "This document is authentic and matches the on-chain fingerprint."}
              {result === VerificationResult.NotFound &&
                "This document is not registered on the blockchain."}
              {result === VerificationResult.Revoked &&
                "This document's passport has been revoked by the owner."}
              {result === VerificationResult.Modified &&
                "This document has been modified since registration."}
            </p>

            {/* Hash Display */}
            {hash && (
              <div className="glass rounded-lg p-4 mb-6 max-w-md mx-auto">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">SHA-256 Hash</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      const ok = await copyToClipboard(hash);
                      if (ok) toast.success("Hash copied!");
                    }}
                  >
                    <Copy className="h-3 w-3 mr-1" />
                    Copy
                  </Button>
                </div>
                <p className="font-mono text-xs break-all mt-1">{hash}</p>
              </div>
            )}

            {/* Passport Info (if found) */}
            {passport && (
              <div className="glass rounded-lg p-4 max-w-md mx-auto text-left space-y-3 mb-6">
                <h3 className="font-semibold text-sm flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  Passport Details
                </h3>
                <Separator />
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-muted-foreground text-xs">Passport ID</span>
                    <p className="font-bold text-primary">#{passport.id}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs">Version</span>
                    <p className="font-bold">v{passport.version}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs">Document Type</span>
                    <p>{DOCUMENT_TYPE_LABELS[passport.docType] || passport.docType}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs">AI Status</span>
                    <Badge variant="outline" className={getAiStatusColor(passport.aiStatus)}>
                      {AI_STATUS_LABELS[passport.aiStatus] || passport.aiStatus}
                    </Badge>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs">Owner</span>
                    <p className="font-mono text-xs">{truncateAddress(passport.owner, 6)}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs">Verifications</span>
                    <p className="flex items-center gap-1">
                      <Eye className="h-3 w-3" />
                      {passport.verificationCount}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs">Registered</span>
                    <p className="text-xs">{formatTimestamp(passport.timestamp)}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs">Status</span>
                    <Badge variant="outline" className={PASSPORT_STATUS_CONFIG[passport.status]?.color || ""}>
                      {PASSPORT_STATUS_CONFIG[passport.status]?.label || passport.status}
                    </Badge>
                  </div>
                </div>
                <Separator />
                <Link href={`/passport/${passport.id}`}>
                  <Button variant="outline" size="sm" className="w-full">
                    <ExternalLink className="h-3 w-3" />
                    View Full Passport
                  </Button>
                </Link>
              </div>
            )}

            {/* Transaction Hash */}
            {txHash && (
              <div className="text-xs text-muted-foreground">
                <a
                  href={getExplorerUrl(txHash)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary transition-colors inline-flex items-center gap-1"
                >
                  View Transaction <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}

            <div className="mt-6">
              <Button variant="outline" onClick={reset}>
                Verify Another Document
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Upload Section */}
      {!result && (
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5 text-primary" />
              Upload to Verify
            </CardTitle>
            <CardDescription>
              The document will be hashed locally and compared against blockchain records.
              Your file is never uploaded or stored.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Error */}
            {error && (
              <div className="flex items-center gap-3 p-3 rounded-lg border border-red-500/30 bg-red-500/5">
                <AlertTriangle className="h-5 w-5 text-red-400 shrink-0" />
                <p className="text-sm text-red-400">{error}</p>
              </div>
            )}

            {/* Dropzone */}
            <div
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all ${
                file
                  ? "border-primary/40 bg-primary/5"
                  : "border-border hover:border-primary/30 hover:bg-primary/5"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
              />
              {file ? (
                <div className="flex items-center justify-center gap-3">
                  <FileText className="h-8 w-8 text-primary" />
                  <div className="text-left">
                    <p className="font-medium">{file.name}</p>
                    <p className="text-sm text-muted-foreground">{formatFileSize(file.size)}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      reset();
                    }}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <>
                  <Search className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
                  <p className="font-medium mb-1">Drop a file to verify</p>
                  <p className="text-sm text-muted-foreground">
                    Any file type supported. Your file never leaves your device.
                  </p>
                </>
              )}
            </div>

            {/* Progress */}
            {(isHashing || isVerifying) && (
              <div className="space-y-3">
                {isHashing && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin text-primary" />
                        Generating hash...
                      </span>
                      <span className="text-sm text-muted-foreground">{hashProgress}%</span>
                    </div>
                    <Progress value={hashProgress} />
                  </div>
                )}
                {isVerifying && !isHashing && (
                  <div className="flex items-center gap-2 text-sm">
                    <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
                    Checking blockchain records...
                  </div>
                )}
              </div>
            )}

            {/* Verify Button */}
            {file && !isHashing && !isVerifying && !result && (
              <Button
                onClick={() => verify(file)}
                variant="glow"
                size="lg"
                className="w-full"
              >
                <Search className="h-5 w-5" />
                Verify Authenticity
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
