import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-amber-500/20 py-8 mt-auto bg-background/60 backdrop-blur-md">
      <div className="container flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <img
            src="/logo-icon.png"
            alt="VeriMind Seal"
            className="h-7 w-auto object-contain drop-shadow-[0_0_8px_rgba(234,179,8,0.4)]"
          />
          <span className="text-sm font-semibold text-foreground">Veri<span className="text-amber-400">Mind</span></span>
          <span className="text-xs text-muted-foreground/60 border-l border-border pl-2">
            Powered by Stellar & Soroban
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <a
            href="https://stellar.org"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-amber-400 transition-colors"
          >
            Stellar Network
          </a>
          <a
            href="https://soroban.stellar.org"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-amber-400 transition-colors"
          >
            Soroban Docs
          </a>
          <a
            href="https://stellar.expert/explorer/testnet"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-amber-400 transition-colors"
          >
            Explorer
          </a>
        </div>
      </div>
    </footer>
  );
}
