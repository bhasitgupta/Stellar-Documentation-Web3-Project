"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Shield,
  Upload,
  Search,
  FileCheck,
  Fingerprint,
  Globe,
  Lock,
  Cpu,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  ChevronRight,
} from "lucide-react";

const fadeInUp = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6 },
};

const stagger = {
  animate: { transition: { staggerChildren: 0.1 } },
};

const features = [
  {
    icon: Fingerprint,
    title: "Cryptographic Fingerprinting",
    description:
      "SHA-256 hashing generates a unique immutable fingerprint for every document. No two files produce the same hash.",
    color: "text-purple-400",
  },
  {
    icon: Globe,
    title: "Decentralized Storage",
    description:
      "Files stored on IPFS, metadata on Stellar's Soroban. No central authority controls your documents.",
    color: "text-cyan-400",
  },
  {
    icon: Cpu,
    title: "AI Detection",
    description:
      "Automatically detect whether content is AI-generated, human-created, or mixed. Metadata-based analysis with no privacy concerns.",
    color: "text-amber-400",
  },
  {
    icon: Shield,
    title: "Trust Passports",
    description:
      "Each verified document receives a unique Trust Passport ID with complete verification history and version tracking.",
    color: "text-emerald-400",
  },
  {
    icon: Lock,
    title: "Privacy Preserving",
    description:
      "Only cryptographic hashes are stored on-chain. Your documents and extracted text never touch the blockchain.",
    color: "text-pink-400",
  },
  {
    icon: FileCheck,
    title: "Instant Verification",
    description:
      "Anyone can verify document authenticity in seconds. No account required. Upload, hash, compare, done.",
    color: "text-blue-400",
  },
];

const documentTypes = [
  "AI Images",
  "PDFs",
  "Certificates",
  "Contracts",
  "Research Papers",
  "Assignments",
  "Resumes",
  "Transcripts",
  "Legal Docs",
  "Government Docs",
  "Licenses",
];

const howItWorks = [
  {
    step: "01",
    title: "Upload Document",
    description:
      "Connect your Stellar wallet and upload any supported document. We generate a SHA-256 fingerprint locally.",
    icon: Upload,
  },
  {
    step: "02",
    title: "Store Securely",
    description:
      "The file goes to IPFS. Only the hash, CID, and metadata are registered on Soroban smart contracts.",
    icon: Globe,
  },
  {
    step: "03",
    title: "Verify Anytime",
    description:
      "Anyone can upload a document to verify. The hash is compared against the blockchain record instantly.",
    icon: Search,
  },
];

export default function HomePage() {
  return (
    <div className="relative">
      {/* ═══════ HERO SECTION ═══════ */}
      <section className="relative overflow-hidden py-20 sm:py-32">
        {/* Animated background orbs */}
        <div className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-stellar-cyan/10 rounded-full blur-3xl animate-float" style={{ animationDelay: "1s" }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-stellar-purple/5 rounded-full blur-3xl" />

        <div className="container relative">
          <motion.div
            className="max-w-4xl mx-auto text-center"
            initial="initial"
            animate="animate"
            variants={stagger}
          >
            <motion.div variants={fadeInUp} className="flex flex-col items-center mb-6">
              <div className="relative group mb-4">
                <div className="absolute inset-0 bg-gradient-to-r from-amber-500/30 via-yellow-500/40 to-amber-500/30 rounded-full blur-3xl group-hover:blur-4xl transition-all" />
                <img
                  src="/logo.png"
                  alt="VeriMind Seal"
                  className="h-44 sm:h-56 w-auto relative object-contain drop-shadow-[0_0_35px_rgba(234,179,8,0.5)] transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <Badge variant="purple" className="px-4 py-1.5 text-sm bg-amber-500/10 text-amber-300 border-amber-500/20 shadow-[0_0_15px_rgba(234,179,8,0.2)]">
                <Sparkles className="w-3.5 h-3.5 mr-1.5 text-amber-400" />
                Verified • Secure • Trust — Powered by Stellar & Soroban
              </Badge>
            </motion.div>

            <motion.h1
              variants={fadeInUp}
              className="text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight mb-6"
            >
              <span className="bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500 bg-clip-text text-transparent">
                VeriMind
              </span>
              <br />
              <span className="text-foreground/95 text-3xl sm:text-5xl lg:text-6xl">
                Verify Any Document.
              </span>
              <br />
              <span className="text-muted-foreground text-2xl sm:text-3xl lg:text-4xl">
                On the Blockchain.
              </span>
            </motion.h1>

            <motion.p
              variants={fadeInUp}
              className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10"
            >
              Generate cryptographic fingerprints for AI-generated content,
              certificates, contracts, and more. Verify authenticity instantly
              without exposing actual content.
            </motion.p>

            <motion.div
              variants={fadeInUp}
              className="flex flex-col sm:flex-row items-center justify-center gap-4"
            >
              <Link href="/upload">
                <Button size="xl" variant="glow" className="group">
                  <Upload className="h-5 w-5" />
                  Register Document
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
              <Link href="/verify">
                <Button size="xl" variant="outline" className="group">
                  <Search className="h-5 w-5" />
                  Verify Document
                </Button>
              </Link>
            </motion.div>

            {/* Supported document types ticker */}
            <motion.div
              variants={fadeInUp}
              className="mt-16 flex flex-wrap items-center justify-center gap-2"
            >
              <span className="text-xs text-muted-foreground mr-2">Supports:</span>
              {documentTypes.map((type) => (
                <span
                  key={type}
                  className="text-xs px-2.5 py-1 rounded-full border border-border/50 text-muted-foreground/70 hover:text-foreground hover:border-primary/30 transition-colors cursor-default"
                >
                  {type}
                </span>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ═══════ FEATURES SECTION ═══════ */}
      <section className="py-20 relative">
        <div className="container">
          <div className="text-center mb-16">
            <Badge variant="outline" className="mb-4">Features</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">
              Trust <span className="gradient-text">Reimagined</span>
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              A complete authenticity verification platform built on Stellar&apos;s
              blazing-fast blockchain with privacy at its core.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="glass-card glass-hover rounded-xl p-6"
              >
                <feature.icon className={`h-10 w-10 ${feature.color} mb-4`} />
                <h3 className="font-semibold text-lg mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════ HOW IT WORKS ═══════ */}
      <section className="py-20 relative">
        <div className="container">
          <div className="text-center mb-16">
            <Badge variant="outline" className="mb-4">How It Works</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">
              Three Steps to <span className="gradient-text">Trust</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {howItWorks.map((item, i) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="relative"
              >
                <div className="glass-card rounded-xl p-8 text-center h-full">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 border border-primary/20 mb-6">
                    <item.icon className="h-7 w-7 text-primary" />
                  </div>
                  <div className="text-5xl font-bold text-primary/10 absolute top-4 right-6">
                    {item.step}
                  </div>
                  <h3 className="font-semibold text-lg mb-3">{item.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                </div>
                {i < howItWorks.length - 1 && (
                  <div className="hidden md:block absolute top-1/2 -right-4 transform -translate-y-1/2">
                    <ChevronRight className="h-6 w-6 text-muted-foreground/30" />
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════ CTA SECTION ═══════ */}
      <section className="py-20 relative">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="max-w-3xl mx-auto glass-card rounded-2xl p-12 text-center relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-stellar-cyan/5" />
            <div className="relative">
              <Shield className="h-12 w-12 text-primary mx-auto mb-6" />
              <h2 className="text-3xl font-bold mb-4">
                Start Verifying Today
              </h2>
              <p className="text-muted-foreground mb-8 max-w-lg mx-auto">
                Connect your Stellar wallet and register your first document.
                Join the decentralized trust revolution.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link href="/upload">
                  <Button size="lg" variant="glow">
                    <Upload className="h-4 w-4" />
                    Get Started
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
              <div className="mt-8 flex items-center justify-center gap-6 text-sm text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Free on Testnet
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  No Sign-up Required
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Open Source
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
