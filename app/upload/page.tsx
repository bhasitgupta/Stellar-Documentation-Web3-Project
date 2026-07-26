"use client";

import { useState, useCallback, useRef } from "react";
import { useWallet } from "@/hooks/use-wallet";
import { useRegisterPassport } from "@/hooks/use-passport";
import { usePassportStore } from "@/lib/stores/passport-store";
import { hashFile } from "@/lib/crypto/hash";
import { uploadToIPFS } from "@/lib/ipfs/client";
import { processOCR, isOCRSupported } from "@/lib/ocr/processor";
import { detectAIContent } from "@/lib/ai/detector";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { DocumentType, AiStatus, UploadStep, DOCUMENT_TYPE_LABELS, AI_STATUS_LABELS, FILE_SIZE_LIMITS, ALL_SUPPORTED_MIMES } from "@/types";
import { formatFileSize, truncateHash } from "@/lib/utils";
import { getAiStatusColor } from "@/lib/ai/detector";
import {
  Upload, FileText, Fingerprint, Cloud, Shield, CheckCircle2,
  AlertTriangle, Loader2, X, Wallet, Sparkles, ArrowRight, Copy
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

const STEPS = [
  { label: "Select File", icon: FileText },
  { label: "Generate Hash", icon: Fingerprint },
  { label: "AI Detection", icon: Sparkles },
  { label: "Upload IPFS", icon: Cloud },
  { label: "Register On-Chain", icon: Shield },
  { label: "Complete", icon: CheckCircle2 },
];

export default function UploadPage() {
  const { address, isConnected, connect } = useWallet();
  const registerPassport = useRegisterPassport();
  const store = usePassportStore();
  const { upload } = store;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [passportId, setPassportId] = useState<number | null>(null);
  const [docType, setDocType] = useState<DocumentType>(DocumentType.Pdf);

  const handleFileSelect = useCallback(
    (file: File | null) => {
      if (!file) return;

      if (file.size > FILE_SIZE_LIMITS.MAX_FILE_SIZE) {
        toast.error("File too large", {
          description: `Maximum file size is ${formatFileSize(FILE_SIZE_LIMITS.MAX_FILE_SIZE)}`,
        });
        return;
      }

      store.resetUpload();
      store.setFile(file);
      store.setStep(UploadStep.SelectFile);
    },
    [store]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file) handleFileSelect(file);
    },
    [handleFileSelect]
  );

  const processFile = useCallback(async () => {
    if (!upload.file || !address) return;

    try {
      // Step 1: Hash
      store.setStep(UploadStep.GenerateHash);
      store.setHashing(true);
      const fileHash = await hashFile(upload.file, (p) => store.setHashProgress(p));
      store.setHash(fileHash);
      store.setHashing(false);

      // Step 2: AI Detection
      store.setStep(UploadStep.DetectAI);
      const aiResult = await detectAIContent(upload.file);
      store.setAiStatus(aiResult.status);

      // OCR if supported
      let ocrHash = "none";
      if (isOCRSupported(upload.file.type)) {
        const ocrResult = await processOCR(upload.file);
        ocrHash = ocrResult.ocrHash;
        store.setOcrHash(ocrResult.ocrHash);
        store.setOcrText(ocrResult.extractedText);
      }

      // Step 3: IPFS Upload
      store.setStep(UploadStep.UploadIPFS);
      store.setUploading(true);
      const cid = await uploadToIPFS(upload.file, {
        hash: fileHash,
        docType,
        owner: address,
      }, (p) => store.setUploadProgress(p));
      store.setIpfsCid(cid);
      store.setUploading(false);

      // Step 4: Register on Soroban
      store.setStep(UploadStep.RegisterOnChain);
      store.setRegistering(true);

      const result = await registerPassport.mutateAsync({
        fileHash,
        ipfsCid: cid,
        docType,
        aiStatus: aiResult.status,
        ocrHash,
      });

      setPassportId(result.passportId);
      store.setRegistering(false);
      store.setStep(UploadStep.Complete);
    } catch (error) {
      store.setUploadError(
        error instanceof Error ? error.message : "Upload failed"
      );
    }
  }, [upload.file, address, docType, store, registerPassport]);

  if (!isConnected) {
    return (
      <div className="container py-20">
        <div className="max-w-md mx-auto text-center glass-card rounded-2xl p-12">
          <Wallet className="h-16 w-16 text-primary mx-auto mb-6 animate-float" />
          <h1 className="text-2xl font-bold mb-3">Connect Wallet to Upload</h1>
          <p className="text-muted-foreground mb-8">
            You need a Stellar wallet to register documents on the blockchain.
          </p>
          <Button onClick={connect} variant="glow" size="lg">
            <Wallet className="h-5 w-5" />
            Connect Wallet
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-10 max-w-3xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Register Document</h1>
        <p className="text-muted-foreground">
          Upload a file to generate its cryptographic fingerprint and register it on Stellar.
        </p>
      </div>

      {/* Step Indicators */}
      <div className="flex items-center justify-between mb-10 px-4">
        {STEPS.map((step, i) => {
          const isActive = upload.step === i;
          const isDone = upload.step > i;
          return (
            <div key={step.label} className="flex flex-col items-center gap-1.5 flex-1">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 ${
                  isDone
                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                    : isActive
                    ? "bg-primary/20 text-primary border border-primary/30 animate-pulse_glow"
                    : "bg-secondary/50 text-muted-foreground border border-border"
                }`}
              >
                {isDone ? <CheckCircle2 className="h-5 w-5" /> : <step.icon className="h-4 w-4" />}
              </div>
              <span className={`text-[10px] font-medium ${isActive ? "text-primary" : "text-muted-foreground"}`}>
                {step.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Error State */}
      {upload.error && (
        <Card className="mb-6 border-red-500/30 bg-red-500/5">
          <CardContent className="p-4 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-red-400 shrink-0" />
            <div className="flex-1">
              <p className="text-sm text-red-400">{upload.error}</p>
            </div>
            <Button variant="ghost" size="icon" onClick={() => store.setUploadError(null)}>
              <X className="h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Complete State */}
      {upload.step === UploadStep.Complete && passportId && (
        <Card className="glass-card border-emerald-500/30 mb-6">
          <CardContent className="p-8 text-center">
            <div className="w-20 h-20 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="h-10 w-10 text-emerald-400" />
            </div>
            <h2 className="text-2xl font-bold mb-2">Passport Created!</h2>
            <p className="text-muted-foreground mb-6">
              Your document has been registered on the Stellar blockchain.
            </p>

            <div className="glass rounded-lg p-4 mb-6 max-w-sm mx-auto text-left space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Passport ID</span>
                <span className="font-bold text-primary">#{passportId}</span>
              </div>
              <Separator />
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">File Hash</span>
                <span className="font-mono text-xs">{truncateHash(upload.hash, 10)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">IPFS CID</span>
                <span className="font-mono text-xs">{truncateHash(upload.ipfsCid, 10)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">AI Status</span>
                <Badge variant="outline" className={getAiStatusColor(upload.aiStatus)}>
                  {AI_STATUS_LABELS[upload.aiStatus]}
                </Badge>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href={`/passport/${passportId}`}>
                <Button variant="glow">
                  <Shield className="h-4 w-4" />
                  View Passport
                </Button>
              </Link>
              <Button
                variant="outline"
                onClick={() => {
                  store.resetUpload();
                  setPassportId(null);
                }}
              >
                Upload Another
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Upload Form */}
      {upload.step < UploadStep.Complete && (
        <Card className="glass-card">
          <CardHeader>
            <CardTitle>Upload File</CardTitle>
            <CardDescription>
              Drag & drop or click to select a file for registration.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Dropzone */}
            <div
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all duration-200 ${
                upload.file
                  ? "border-primary/40 bg-primary/5"
                  : "border-border hover:border-primary/30 hover:bg-primary/5"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept={ALL_SUPPORTED_MIMES.join(",")}
                onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
              />
              {upload.file ? (
                <div className="flex items-center justify-center gap-3">
                  <FileText className="h-8 w-8 text-primary" />
                  <div className="text-left">
                    <p className="font-medium">{upload.file.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatFileSize(upload.file.size)} · {upload.file.type || "Unknown type"}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      store.resetUpload();
                    }}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <>
                  <Upload className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
                  <p className="font-medium mb-1">Drop your file here or click to browse</p>
                  <p className="text-sm text-muted-foreground">
                    PDF, Images, Documents up to {formatFileSize(FILE_SIZE_LIMITS.MAX_FILE_SIZE)}
                  </p>
                </>
              )}
            </div>

            {/* Document Type */}
            {upload.file && (
              <div>
                <Label className="mb-3 block">Document Type</Label>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {Object.entries(DOCUMENT_TYPE_LABELS).map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => setDocType(key as DocumentType)}
                      className={`px-3 py-2 rounded-lg text-xs font-medium border transition-all ${
                        docType === key
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border text-muted-foreground hover:border-primary/30"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Progress */}
            {upload.step > UploadStep.SelectFile && upload.step < UploadStep.Complete && (
              <div className="space-y-3">
                <Separator />
                {upload.isHashing && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin text-primary" />
                        Generating SHA-256 hash...
                      </span>
                      <span className="text-sm text-muted-foreground">{upload.hashProgress}%</span>
                    </div>
                    <Progress value={upload.hashProgress} />
                  </div>
                )}

                {upload.hash && !upload.isHashing && (
                  <div className="flex items-center gap-2 text-sm">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <span>Hash: </span>
                    <span className="font-mono text-xs text-muted-foreground">{truncateHash(upload.hash, 16)}</span>
                  </div>
                )}

                {upload.isUploading && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
                        Uploading to IPFS...
                      </span>
                      <span className="text-sm text-muted-foreground">{upload.uploadProgress}%</span>
                    </div>
                    <Progress value={upload.uploadProgress} className="[&>div]:bg-cyan-500" />
                  </div>
                )}

                {upload.isRegistering && (
                  <div className="flex items-center gap-2 text-sm">
                    <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
                    <span>Registering on Soroban... Please approve in your wallet.</span>
                  </div>
                )}
              </div>
            )}

            {/* Submit Button */}
            {upload.file && upload.step < UploadStep.GenerateHash && (
              <Button
                onClick={processFile}
                variant="glow"
                size="lg"
                className="w-full"
                disabled={registerPassport.isPending}
              >
                <Shield className="h-5 w-5" />
                Register on Blockchain
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
