# DiplomaChain

A blockchain-based diploma verification system using the Blockcerts standard on Ethereum Sepolia testnet. Universities issue digital diplomas anchored to the blockchain; anyone can verify authenticity by uploading a diploma JSON file.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/diploma-app run dev` — run the frontend (port assigned via PORT env)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Optional env: `ETHEREUM_PRIVATE_KEY` — Sepolia wallet private key for real blockchain anchoring
- Optional env: `ETHEREUM_RPC_URL` — Custom Sepolia RPC URL (defaults to https://ethereum-sepolia-rpc.publicnode.com)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS, shadcn/ui, wouter (routing), TanStack Query
- API: Express 5 + ethers.js (Ethereum)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (zod/v4), drizzle-zod
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Language: Uzbek (O'zbek tili)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/db/src/schema/certificates.ts` — Drizzle certificate table schema
- `artifacts/api-server/src/routes/certificates.ts` — All certificate API routes
- `artifacts/api-server/src/lib/blockchain.ts` — Blockcerts document builder + Ethereum anchoring/verification
- `artifacts/diploma-app/src/` — React frontend (pages: dashboard, issue, verify, diplomas, diploma-detail)

## Architecture decisions

- **Blockcerts v3 format**: Certificates follow the Open Badges v3 / Verifiable Credentials standard — JSON-LD documents with `@context`, `credentialSubject`, and `signature.anchors` pointing to the Ethereum tx.
- **Demo mode without private key**: If `ETHEREUM_PRIVATE_KEY` is not set, certificates are saved as `pending` status. Anchoring only happens when the key is provided.
- **Hash anchoring strategy**: SHA-256 hash of the certificate's core fields is embedded in Ethereum tx data as `blockcerts:<hash>` — no smart contract required, minimizes gas costs.
- **Verification is trustless**: The verify page parses the uploaded JSON, recomputes the hash, and checks the Sepolia tx data — no backend trust needed beyond the public blockchain.
- **serializeCert helper**: Drizzle returns `createdAt` as a JS `Date` object; all routes serialize it to ISO string before Zod parsing to avoid type mismatches.

## Product

- **Dashboard**: Live stats (total / anchored / pending / revoked) + recent diplomas list
- **Issue Diploma**: Form to create a Blockcerts-compliant diploma and anchor its hash to Ethereum Sepolia
- **Verify Diploma**: Drag-and-drop JSON upload with step-by-step blockchain verification result
- **All Diplomas**: Searchable/filterable table of all issued certificates with status badges
- **Diploma Detail**: Full certificate info, Etherscan tx link, download JSON button, revoke action

## User preferences

- Uzbek language (O'zbek tili) throughout the entire UI
- No emojis in the UI

## Gotchas

- Route order matters in Express 5: `/certificates/verify` and `/certificates/stats` must be registered BEFORE `/certificates/:id` or they match the `:id` param.
- `createdAt` from Drizzle is a `Date` object — always call `serializeCert()` before passing to Zod parsers.
- Always run `pnpm --filter @workspace/api-spec run codegen` after OpenAPI spec changes before writing route handlers.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
