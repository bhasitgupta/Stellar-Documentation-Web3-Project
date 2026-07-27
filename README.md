# 🛡️ AI Trust Passport

> Decentralized document authenticity verification powered by **Stellar & Soroban**

AI Trust Passport is a production-ready decentralized application that generates cryptographic fingerprints (SHA-256) for any uploaded file and stores immutable verification metadata on the Stellar blockchain via Soroban smart contracts. Files are stored on IPFS while only lightweight metadata lives on-chain, ensuring privacy and efficiency.

---

## ✨ Features

### Core
- **Document Registration** — Upload any document, generate SHA-256 hash, store on IPFS, register metadata on Soroban
- **Instant Verification** — Anyone can verify a document's authenticity by comparing its hash against blockchain records
- **Trust Passports** — Each registered document receives a unique Passport ID with full verification history
- **AI Content Detection** — Metadata-based heuristic analysis classifies content as AI-Generated, Human-Created, Mixed, or Unknown
- **OCR Integration** — Scanned documents are processed via Tesseract.js; only the OCR hash is stored (never the extracted text)
- **Version Control** — Upload new versions, link them together, preserve previous fingerprints
- **Revocation System** — Document owners can revoke passports, mark expired certificates, invalidate credentials
- **Search** — Find passports by ID, hash, wallet address, document type, or status

### Blockchain
- **Soroban Smart Contract** — Custom production contract with passport CRUD, verification, versioning, revocation, events
- **Wallet Integration** — Freighter wallet support with connect/disconnect, balance display, network detection
- **Transaction Tracking** — Every interaction shows Pending/Confirmed/Failed with explorer links
- **Real-Time Events** — Live activity feed from contract events via Soroban RPC polling
- **Event Feed** — Passport Created, Verification Requested/Passed/Failed, Document Updated/Revoked, Version Created

### UI/UX
- **Dark Mode** — Premium glassmorphism dark theme with Stellar-inspired color palette
- **Responsive Design** — Mobile-first layout that works on all screen sizes
- **Drag & Drop Upload** — Intuitive file upload with progress tracking
- **Multi-Step Wizard** — Step-by-step upload flow: Hash → AI Detection → IPFS → Register
- **Toast Notifications** — Real-time feedback for all actions via Sonner
- **Skeleton Loaders** — Loading states for all async content
- **Empty States** — Helpful empty states guiding users to take action
- **Micro-Animations** — Smooth transitions via Framer Motion
- **Dashboard** — Wallet stats, registered documents, verification history, charts

### Supported Document Types
AI Images · PDFs · Certificates · Contracts · Research Papers · College Assignments · Resumes · Academic Transcripts · Legal Documents · Government Documents · Digital Licenses

---

## 🏗️ Architecture

```
┌──────────────────┐     ┌──────────────┐     ┌─────────────────┐
│   Next.js 15     │────▶│  Soroban RPC  │────▶│ Soroban Contract│
│   Frontend       │     │   (Testnet)   │     │  (On-Chain)     │
│                  │     └──────────────┘     │                 │
│  ┌─────────────┐ │                           │  ● Passport CRUD│
│  │ Web Crypto  │ │     ┌──────────────┐     │  ● Verification │
│  │ (SHA-256)   │ │────▶│   IPFS/Pinata│     │  ● Versioning   │
│  └─────────────┘ │     │  (Off-Chain) │     │  ● Revocation   │
│                  │     └──────────────┘     │  ● Events       │
│  ┌─────────────┐ │                           └─────────────────┘
│  │ Tesseract.js│ │     ┌──────────────┐
│  │ (OCR)       │ │────▶│  Freighter   │
│  └─────────────┘ │     │  (Wallet)    │
└──────────────────┘     └──────────────┘
```

**On-chain (Soroban):** Passport ID, File Hash, IPFS CID, Owner, Timestamp, Doc Type, AI Status, Status, OCR Hash, Version, Verification Count

**Off-chain (IPFS):** Actual file content (encrypted via Pinata)

**Client-side:** SHA-256 hashing, OCR text extraction, AI metadata detection — nothing leaves the browser except the hash and CID

---

## 📝 Smart Contract

### Methods

| Method | Type | Description |
|--------|------|-------------|
| `initialize` | Write | Set admin, init counters |
| `register_passport` | Write | Register document, returns passport ID |
| `verify_document` | Write | Compare hash, increment verification count |
| `update_version` | Write | Create new version, link to previous |
| `revoke_passport` | Write | Mark passport as revoked |
| `mark_expired` | Admin | Mark certificate as expired |
| `get_passport` | Read | Get passport by ID |
| `get_passport_by_hash` | Read | Lookup by file hash |
| `get_user_passports` | Read | List all user passport IDs |
| `get_total_passports` | Read | Global passport count |
| `get_total_verifications` | Read | Global verification count |
| `get_verification_count` | Read | Per-passport verification count |
| `get_version_chain` | Read | Trace version history |
| `get_admin` | Read | Get admin address |

### Storage
- **Persistent:** Passport data, hash indexes, user passport lists
- **Instance:** Admin address, next ID counter, global totals

### Events
- `init` — Contract initialized
- `register` — Passport created
- `verify` — Document verified
- `version` — Version updated
- `revoke` — Passport revoked
- `expire` — Passport expired

---

## 🛠️ Tech Stack

| Category | Technology |
|----------|-----------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript (Strict Mode) |
| Styling | Tailwind CSS 3 + shadcn/ui |
| State Management | Zustand 5 |
| Server State | TanStack Query 5 |
| Forms | React Hook Form + Zod |
| Smart Contract | Soroban SDK (Rust) |
| Blockchain SDK | @stellar/stellar-sdk |
| Wallet | Freighter (@stellar/freighter-api) |
| File Storage | IPFS via Pinata |
| OCR | Tesseract.js 5 |
| Hashing | Web Crypto API (SHA-256) |
| Animations | Framer Motion |
| Notifications | Sonner |
| Icons | Lucide React |
| Charts | Recharts |

---

## 🚀 Setup Instructions

### Prerequisites
- Node.js 18+ and npm
- [Freighter Wallet](https://freighter.app) browser extension
- [Pinata](https://pinata.cloud) account (free tier) for IPFS

### 1. Clone & Install

```bash
git clone <repository-url>
cd ai-trust-passport
npm install
```

### 2. Environment Variables

```bash
cp .env.example .env.local
```

Edit `.env.local` with your values:

```env
# Stellar (defaults to Testnet)
NEXT_PUBLIC_STELLAR_NETWORK=testnet
NEXT_PUBLIC_STELLAR_RPC_URL=https://soroban-testnet.stellar.org
NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE=Test SDF Network ; September 2015
NEXT_PUBLIC_STELLAR_HORIZON_URL=https://horizon-testnet.stellar.org
NEXT_PUBLIC_STELLAR_EXPLORER_URL=https://stellar.expert/explorer/testnet

# Contract ID (replace after deployment)
NEXT_PUBLIC_CONTRACT_ID=CONTRACT_ID_TO_BE_PROVIDED

# Pinata IPFS
NEXT_PUBLIC_PINATA_GATEWAY_URL=https://gateway.pinata.cloud/ipfs
NEXT_PUBLIC_PINATA_JWT=your_pinata_jwt_here
```

### 3. Wallet Setup

1. Install [Freighter](https://freighter.app) browser extension
2. Create or import a Stellar account
3. Switch to **Testnet** in Freighter settings
4. Fund your account with testnet XLM via [Friendbot](https://laboratory.stellar.org/#account-creator?network=test)

### 4. Running Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 📦 Deployment

### Vercel

```bash
npm i -g vercel
vercel
```

Set all environment variables in Vercel project settings.

---

## 🔑 Contract Deployment

The smart contract is at `contracts/ai-trust-passport/`.

After manual deployment, update the single constant:

```typescript
// lib/stellar/config.ts
export const CONTRACT_ID = "YOUR_DEPLOYED_CONTRACT_ID";
```

Or set the environment variable:

```env
NEXT_PUBLIC_CONTRACT_ID=YOUR_DEPLOYED_CONTRACT_ID
```

### Smart Contract Address 
```
CB465Z77EA4FKVDEQFAKPPTRTCAS4GTF7BRAKAHJKHJ3YHON33SHLF6H
```

### Example Transaction Hash Placeholder
```
TRANSACTION_HASH_HERE
```

---

## 📁 Project Structure

```
├── app/                    # Next.js App Router pages
│   ├── page.tsx           # Landing page
│   ├── layout.tsx         # Root layout + providers
│   ├── globals.css        # Global styles + CSS variables
│   ├── dashboard/         # Wallet dashboard
│   ├── upload/            # Document upload wizard
│   ├── verify/            # Document verification
│   ├── passport/[id]/     # Passport detail view
│   ├── activity/          # Real-time event feed
│   └── transactions/      # Transaction history
├── components/
│   ├── ui/                # shadcn/ui primitives
│   ├── layout/            # Header, Footer
│   └── wallet/            # Wallet connect button
├── contracts/
│   └── ai-trust-passport/
│       ├── Cargo.toml
│       └── src/
│           ├── lib.rs     # ALL contract logic
│           └── test.rs    # ALL contract tests
├── hooks/                 # React hooks
├── lib/
│   ├── stellar/           # Blockchain integration
│   │   ├── config.ts      # CONTRACT_ID (single source of truth)
│   │   ├── client.ts      # Soroban RPC client
│   │   ├── contract.ts    # Contract interaction layer
│   │   ├── wallet.ts      # Wallet integration
│   │   ├── events.ts      # Event polling
│   │   └── transactions.ts# Transaction tracking
│   ├── crypto/hash.ts     # SHA-256 hashing
│   ├── ipfs/client.ts     # Pinata IPFS integration
│   ├── ocr/processor.ts   # Tesseract.js OCR
│   ├── ai/detector.ts     # AI content detection
│   ├── stores/            # Zustand state stores
│   ├── providers.tsx      # TanStack Query + Sonner
│   └── utils.ts           # Utility functions
├── types/index.ts         # All TypeScript types + Zod schemas
├── package.json
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
└── README.md
```

---

## 📜 License

MIT
