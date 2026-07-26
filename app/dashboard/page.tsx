"use client";

import { useWallet } from "@/hooks/use-wallet";
import { useUserPassportsQuery, usePassportDetailsQuery, useTotalPassportsQuery, useTotalVerificationsQuery } from "@/hooks/use-passport";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { truncateAddress, truncateHash, formatTimestamp, formatNumber, getDocTypeColor } from "@/lib/utils";
import { DOCUMENT_TYPE_LABELS, PASSPORT_STATUS_CONFIG } from "@/types";
import Link from "next/link";
import {
  Shield, FileText, CheckCircle2, XCircle, Wallet, Upload, ExternalLink,
  TrendingUp, Eye, Clock, BarChart3, ArrowUpRight
} from "lucide-react";

export default function DashboardPage() {
  const { address, isConnected, balances, connect } = useWallet();
  const { data: passportIds, isLoading: loadingIds } = useUserPassportsQuery();
  const { data: passports, isLoading: loadingPassports } = usePassportDetailsQuery(passportIds || []);
  const { data: totalPassports } = useTotalPassportsQuery();
  const { data: totalVerifications } = useTotalVerificationsQuery();

  if (!isConnected) {
    return (
      <div className="container py-20">
        <div className="max-w-md mx-auto text-center glass-card rounded-2xl p-12">
          <Wallet className="h-16 w-16 text-primary mx-auto mb-6 animate-float" />
          <h1 className="text-2xl font-bold mb-3">Connect Your Wallet</h1>
          <p className="text-muted-foreground mb-8">
            Connect your Stellar wallet to view your dashboard, registered documents, and verification history.
          </p>
          <Button onClick={connect} variant="glow" size="lg">
            <Wallet className="h-5 w-5" />
            Connect Wallet
          </Button>
        </div>
      </div>
    );
  }

  const activePassports = passports?.filter((p) => p.status === "Active") || [];
  const revokedPassports = passports?.filter((p) => p.status === "Revoked") || [];
  const totalUserVerifications = passports?.reduce((sum, p) => sum + p.verificationCount, 0) || 0;

  return (
    <div className="container py-10">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back, <span className="font-mono text-foreground">{truncateAddress(address!, 8)}</span>
        </p>
      </div>

      {/* Wallet Info */}
      <Card className="glass-card mb-8">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
                <Wallet className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Connected Wallet</p>
                <p className="font-mono text-sm">{address}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              {balances.map((b) => (
                <div key={b.asset} className="text-right">
                  <p className="text-sm text-muted-foreground">{b.asset}</p>
                  <p className="font-semibold">{b.balance}</p>
                </div>
              ))}
              <Badge variant="success">Testnet</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Your Documents", value: passports?.length || 0, icon: FileText, color: "text-primary" },
          { label: "Active Passports", value: activePassports.length, icon: CheckCircle2, color: "text-emerald-400" },
          { label: "Your Verifications", value: totalUserVerifications, icon: Eye, color: "text-cyan-400" },
          { label: "Revoked", value: revokedPassports.length, icon: XCircle, color: "text-red-400" },
        ].map((stat) => (
          <Card key={stat.label} className="glass-card glass-hover">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <stat.icon className={`h-5 w-5 ${stat.color}`} />
                <ArrowUpRight className="h-4 w-4 text-muted-foreground/50" />
              </div>
              <p className="text-2xl font-bold">{formatNumber(stat.value)}</p>
              <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Global Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
        <Card className="glass-card">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
              <BarChart3 className="h-5 w-5 text-purple-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Global Passports</p>
              <p className="text-xl font-bold">{formatNumber(totalPassports || 0)}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-cyan-500/10 flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-cyan-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Global Verifications</p>
              <p className="text-xl font-bold">{formatNumber(totalVerifications || 0)}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Separator className="mb-8" />

      {/* Passport List */}
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold">Your Passports</h2>
        <Link href="/upload">
          <Button size="sm" variant="glow">
            <Upload className="h-4 w-4" />
            New Upload
          </Button>
        </Link>
      </div>

      {loadingIds || loadingPassports ? (
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : !passports || passports.length === 0 ? (
        <Card className="glass-card">
          <CardContent className="p-12 text-center">
            <Shield className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="font-semibold text-lg mb-2">No Passports Yet</h3>
            <p className="text-muted-foreground mb-6">
              Upload your first document to receive a Trust Passport.
            </p>
            <Link href="/upload">
              <Button variant="glow">
                <Upload className="h-4 w-4" />
                Upload Document
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {passports.map((passport) => {
            const statusConfig = PASSPORT_STATUS_CONFIG[passport.status];
            return (
              <Link key={passport.id} href={`/passport/${passport.id}`}>
                <Card className="glass-card glass-hover cursor-pointer">
                  <CardContent className="p-5">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <Shield className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold">Passport #{passport.id}</span>
                            <Badge className={statusConfig?.color || ""} variant="outline">
                              {statusConfig?.label || passport.status}
                            </Badge>
                            <Badge variant="outline" className={getDocTypeColor(passport.docType)}>
                              {DOCUMENT_TYPE_LABELS[passport.docType] || passport.docType}
                            </Badge>
                          </div>
                          <p className="text-xs font-mono text-muted-foreground">
                            {truncateHash(passport.fileHash, 12)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-6 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5" />
                          {passport.verificationCount}
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {formatTimestamp(passport.timestamp)}
                        </div>
                        <span className="text-xs bg-secondary/50 px-2 py-0.5 rounded">
                          v{passport.version}
                        </span>
                        <ExternalLink className="h-4 w-4" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
