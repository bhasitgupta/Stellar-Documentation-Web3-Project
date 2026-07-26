import type { Metadata } from "next";
import { Providers } from "@/lib/providers";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import DarkVeil from "@/components/ui/dark-veil";
import "./globals.css";

export const metadata: Metadata = {
  title: "VeriMind | Decentralized Document Verification",
  description:
    "Verify the authenticity of AI-generated documents, certificates, and digital assets using blockchain-powered cryptographic fingerprinting on Stellar & Soroban.",
  keywords: [
    "VeriMind",
    "AI verification",
    "document authenticity",
    "blockchain",
    "Stellar",
    "Soroban",
    "IPFS",
    "digital passport",
    "trust",
    "certificate verification",
  ],
  authors: [{ name: "VeriMind" }],
  openGraph: {
    title: "VeriMind — Decentralized Document Verification",
    description:
      "Decentralized document authenticity verification powered by Stellar & Soroban",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-background text-foreground antialiased overflow-x-hidden">
        <Providers>
          <div className="relative flex min-h-screen flex-col">
            {/* Background effects */}
            <div className="fixed inset-0 -z-20 pointer-events-none opacity-50">
              <DarkVeil
                hueShift={49}
                speed={0.5}
                scanlineFrequency={0.3}
                warpAmount={0.3}
                noiseIntensity={0.04}
              />
            </div>
            <div className="fixed inset-0 bg-hero-gradient -z-10 opacity-70 pointer-events-none" />
            <div className="fixed inset-0 bg-grid -z-10 opacity-20 pointer-events-none" />

            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </Providers>
      </body>
    </html>
  );
}
