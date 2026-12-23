# trencherai-x402-mcp

[![TrencherAI x402 MCP server](https://glama.ai/mcp/servers/SoyNull/trencherai-x402-mcp/badges/score.svg)](https://glama.ai/mcp/servers/SoyNull/trencherai-x402-mcp)
[![Listed on mcpservers.org](https://mcpservers.org/badge.svg)](https://mcpservers.org/servers/soynull/trencherai-x402-mcp)
[![TrencherAI x402 MCP on mcprush](https://mcprush.com/badge/trencherai-x402-mcp/score.svg)](https://mcprush.com/to/trencherai-x402-mcp?ref=badge)

Zero-signup, pay-per-call **Model Context Protocol (MCP)** server and agent skill for **[TrencherAI](https://aitrencher.xyz)** deterministic on-chain crypto intelligence endpoints at `https://api.aitrencher.xyz`.

Powered by **[x402 v2](https://www.x402.org/)** with gasless EIP-3009 USDC settlement on **Base** (`eip155:8453`). No API keys, no subscriptions, no rate-limit tiers — agents pay only for the exact calls they make (`$0.001`–`$0.03` USDC per call).

> Want free real-time Telegram alerts for traders? Use **[@TrencherAiBot](https://t.me/TrencherAiBot)** on Telegram (free for all users).

---


## Remote HTTP MCP (no install, free tools)

Connect immediately over Streamable HTTP with zero local install or wallet setup:

```bash
claude mcp add --transport http trencherai https://api.aitrencher.xyz/mcp
```

- **Live free tools** (no wallet required): `get_prices`, `free_gas_tracker` (also available via `GET /api/prices` and `GET /api/free/gas-tracker`, 20 req/day per IP) and `free_pre_buy_check` (`GET /api/free/pre-buy-check`, 10 req/day per IP).
- **Agent quickstart (`llms.txt`)**: [`https://api.aitrencher.xyz/llms.txt`](https://api.aitrencher.xyz/llms.txt)
- **Full paid suite (auto-signing Base USDC)**: use `npx -y trencherai-x402-mcp` with `X402_PRIVATE_KEY`.

---

## Endpoint Catalog (12 endpoints, x402 v2, USDC on Base)

### Trenching / Crypto Intelligence
| MCP tool | Endpoint | Price | Key params |
|---|---|---|---|
| `honeypot_check` | `GET /api/honeypot-check` | $0.003 | `token`, `chain` (`base`) |
| `pre_buy_check` | `GET /api/pre-buy-check` | $0.02 | `address`, `chain`, `maxInsiderPct` (25), `minScore` (65), `checks` (anti-bundler,score,thesis) |
| `anti_bundler` | `GET /api/anti-bundler` | $0.02 | `address`, `chain`, `creator` |
| `token_thesis` | `GET /api/thesis` | $0.01 | `address`, `chain`, `limit`, `news_hours` |
| `score_token` | `GET /api/score-token` | $0.01 | `address` |
| `hot_tokens` | `GET /api/hot-tokens` | $0.005 | `limit`, `min_score`, `hours` |
| `smart_money_activity` | `GET /api/smart-money/activity` | $0.03 | `hours`, `limit` |

### General Agent Utilities
| MCP tool | Endpoint | Price | Key params |
|---|---|---|---|
| `url_to_markdown` | `GET /api/url-to-markdown` | $0.002 | `url`, `maxChars` (12000), `includeLinks`, `includeMeta` |
| `domain_intel` | `GET /api/domain-intel` | $0.002 | `domain`, `checks` (dns,ssl,http) |

### On-Chain Utilities
| MCP tool | Endpoint | Price | Key params |
|---|---|---|---|
| `ping` | `GET /api/ping` | $0.001 | none (minimal x402 v2 wallet & settlement test route) |
| `gas_tracker` | `GET /api/gas-tracker` | $0.001 | `chains` (base,ethereum,arbitrum,optimism) |
| `wallet_profile` | `GET /api/wallet-profile` | $0.005 | `address`, `chain` (base), `include` (balances,code,nonce) |

All 12 endpoints are 100% deterministic `GET` reads (zero LLM calls, zero state mutation) and declare `x-idempotency` metadata (`idempotent: true`, `safeToRetry: true`, `sideEffects: "none"`, `replayProtection: "x402-v2-nonce"`). Every parameter is optional except the target (`address`, `url`, `domain`), so agents can tune each call to their own strategy.

## Ready-to-Run Developer Examples

| Example | What it does | Cost per run |
| :--- | :--- | :--- |
| [`examples/base-prebuy-guard`](./examples/base-prebuy-guard) | `shouldBuyToken()` PASS/BLOCK gate to call before every swap in a Base sniper or trading bot | $0.02 ($0.04 with strict anti-bundler) |
| [`examples/smart-money-watcher`](./examples/smart-money-watcher) | 24/7 smart money poller that auto pre-buy-checks new tokens under a hard session budget | $0.03 per poll + $0.02 per new token (default cap $0.25) |
| [`examples/claude-cursor-due-diligence`](./examples/claude-cursor-due-diligence) | MCP configs + skill for Claude Code / Cursor / OpenClaw that output a PASS/WARN/BLOCK verdict | ~$0.045 per token |

## Examples

```bash
# Strict pre-buy check: fail above 15% insiders, require score 75, skip thesis
curl -i "https://api.aitrencher.xyz/api/pre-buy-check?address=0x4ed4e862860bed51a9570b96d89af5e1b0efefed&maxInsiderPct=15&minScore=75&checks=anti-bundler,score"
curl -i "https://api.aitrencher.xyz/api/url-to-markdown?url=https://example.com&maxChars=4000&includeLinks=false"
curl -i "https://api.aitrencher.xyz/api/domain-intel?domain=aitrencher.xyz&checks=ssl,http"
# Test your x402 wallet & Base USDC settlement for $0.001
curl -i "https://api.aitrencher.xyz/api/ping"
curl -i "https://api.aitrencher.xyz/api/gas-tracker?chains=base,optimism"
curl -i "https://api.aitrencher.xyz/api/wallet-profile?address=0xd3c3b0b35a9252f438ac3c86ca0ce18caa02ccab&chain=base&include=balances,code"
```

Example `pre_buy_check` response (configurable):

```json
{
  "address": "0x4ed4e862860bed51a9570b96d89af5e1b0efefed",
  "chain": "base",
  "verdict": "PASS",
  "reasons": ["Clean anti-bundler check (CLEAN, cluster 0.0%, fresh 29%)", "Strong token score (82/100 >= minScore 65)"],
  "config": { "maxInsiderPct": 25, "minScore": 65, "checks": ["anti-bundler", "score", "thesis"] },
  "checkedAt": "2026-12-22T19:00:00.000Z"
}
```

Example `gas_tracker` response:

```json
{
  "chains": ["base", "ethereum"],
  "data": {
    "base": { "chainId": 8453, "gasPriceGwei": 0.0052, "priorityFeeGwei": 0.001, "estimatedSimpleTransferEth": "0.00000011", "estimatedSwapEth": "0.00000078" },
    "ethereum": { "chainId": 1, "gasPriceGwei": 12.45, "priorityFeeGwei": 1, "estimatedSimpleTransferEth": "0.00026145", "estimatedSwapEth": "0.0018675" }
  }
}
```


## Pre-Swap Safety Gate (Coinbase AgentKit / OpenClaw)

Drop this 10-line guard into any Base trading agent before executing a swap:

```ts
import { wrapFetchWithPayment } from "@x402/fetch";
const x402Fetch = wrapFetchWithPayment(fetch, signer); // Base USDC wallet
async function canSwap(token: string) {
  const url = `https://api.aitrencher.xyz/api/pre-buy-check?address=${token}&chain=base&maxInsiderPct=15&minScore=60`;
  const res = await x402Fetch(url);
  const data = await res.json();
  if (data.verdict !== "PASS") throw new Error(`Blocked: ${data.verdict} (${data.reasons?.join("; ")})`);
  return data;
}
```

---

## Coinbase AgentKit ActionProvider

[`agentkit/trencherActionProvider.ts`](./agentkit/trencherActionProvider.ts) is a drop-in AgentKit `ActionProvider` that exposes TrencherAI token-safety checks as agent actions. Paid actions are settled pay-per-call in USDC on Base through `@x402/fetch`; the free preview needs no wallet.

| Action | Endpoint | Price |
|---|---|---|
| `TrencherActionProvider_honeypot_check` | `GET /api/honeypot-check` (`token`, `chain`) | $0.003 |
| `TrencherActionProvider_pre_buy_check` | `GET /api/pre-buy-check` (`address`, `chain`, `maxInsiderPct`, `minScore`, `checks`) | $0.02 |
| `TrencherActionProvider_score_token` | `GET /api/score-token` (`address`) | $0.01 |
| `TrencherActionProvider_anti_bundler` | `GET /api/anti-bundler` (`address`, `chain`, `creator`) | $0.02 |
| `TrencherActionProvider_smart_money_activity` | `GET /api/smart-money/activity` (`hours`, `limit`) | $0.03 |
| `TrencherActionProvider_free_pre_buy_check` | `GET /api/free/pre-buy-check` (`token`, `chain`) | free (10 req/day per IP) |

### Setup

Copy `agentkit/trencherActionProvider.ts` into your project, then:

```bash
npm install @coinbase/agentkit @x402/fetch @x402/core @x402/evm viem zod@^3 reflect-metadata
```

Enable decorators in `tsconfig.json`:

```json
{ "compilerOptions": { "experimentalDecorators": true, "emitDecoratorMetadata": true } }
```

### Usage

```ts
import { AgentKit } from "@coinbase/agentkit";
import { privateKeyToAccount } from "viem/accounts";
import { trencherActionProvider } from "./agentkit/trencherActionProvider.js";

// Base wallet holding USDC. Only used to sign x402 payments; never sent anywhere.
const signer = privateKeyToAccount(process.env.X402_PRIVATE_KEY as `0x${string}`);

const agentKit = await AgentKit.from({
  cdpApiKeyId: process.env.CDP_API_KEY_ID,
  cdpApiKeySecret: process.env.CDP_API_KEY_SECRET,
  actionProviders: [
    trencherActionProvider({ signer, maxPriceUsd: 0.05 }), // hard cap per paid call
  ],
});
```

Then hand `agentKit.getActions()` to your AgentKit framework adapter (Vercel AI SDK, LangChain, OpenAI Agents) as usual. `free_pre_buy_check` works even when no `signer` is configured. Paid-on-proof: if TrencherAI upstream data is unavailable the API answers `503` and the payment is not settled, so the agent is not charged.

---

## Tools & Pricing (USDC on Base)

| MCP Tool | Endpoint | Price (Base USDC) | Chains | What It Returns |
| :--- | :--- | :---: | :--- | :--- |
| `pre_buy_check` | `GET /api/pre-buy-check` | **$0.02** | Base, BSC, Solana | **All-in-one pre-buy gate:** `PASS`/`WARN`/`FAIL` verdict, reasons, anti-bundler/dev holdings, token score, and thesis intelligence in one call |
| `anti_bundler` | `GET /api/anti-bundler` | **$0.02** | Base, BSC, Solana | Anti-bundler score, `CLEAN`/`LOW_RISK`/`CAUTION`/`HIGH_RISK`/`AVOID_CABAL` verdict, `hardGate`, fresh wallet %, cluster %, on-chain dev holdings %, DexScreener metrics |
| `token_thesis` | `GET /api/thesis` | **$0.01** | Base, BSC, Solana | Verified token theses, breaking news narrative match, OG vs copycat launcher check, or live feed mode (omit `address`) |
| `score_token` | `GET /api/score-token` | **$0.01** | Base | 0–100 deterministic score, `BUY`/`WATCH`/`SKIP` recommendation, smart money signals, pattern win rate, launchpad context |
| `hot_tokens` | `GET /api/hot-tokens` | **$0.005** | Base | Top-scoring Base tokens filtered by `min_score`, `hours`, and `limit` |
| `smart_money_activity` | `GET /api/smart-money/activity` | **$0.03** | Base | Recent smart money wallet entries and accumulation movements on Base |

Discovery & Schema:
- OpenAPI 3.1 (with live response examples): [`https://api.aitrencher.xyz/openapi.json`](https://api.aitrencher.xyz/openapi.json)
- x402 v2 Manifest: [`https://api.aitrencher.xyz/.well-known/x402.json`](https://api.aitrencher.xyz/.well-known/x402.json)

---

## Example JSON Outputs

### `pre_buy_check` (`GET /api/pre-buy-check` — $0.02 USDC)

```json
{
  "address": "0x4ed4e862860bed51a9570b96d89af5e1b0efefed",
  "chain": "base",
  "verdict": "PASS",
  "reasons": [
    "Clean anti-bundler check (CLEAN, cluster 0.0%, fresh 29%)",
    "Strong token score (82/100)"
  ],
  "score": {
    "found": true,
    "symbol": "DEGEN",
    "score": 82,
    "recommendation": "BUY",
    "entry_mcap": 17170000,
    "launchpad": "Clanker",
    "has_smart_money": 1
  },
  "antiBundler": {
    "verdict": "CLEAN",
    "riskLevel": "CLEAN",
    "score": 20,
    "hardGate": false,
    "bundler": {
      "freshPct": 29,
      "clusterPct": 0,
      "sameBlockSupplyPct": 0.8,
      "washFlag": "OK"
    },
    "dev": {
      "currentPct": 0,
      "source": "rpc"
    }
  },
  "thesis": {
    "mode": "token",
    "thesesCount": 1,
    "breakingNewsMatches": []
  },
  "checkedAt": "2026-12-22T18:30:00.000Z"
}
```

### `anti_bundler` (`GET /api/anti-bundler` — $0.02 USDC)

```json
{
  "address": "0x4ed4e862860bed51a9570b96d89af5e1b0efefed",
  "chain": "base",
  "symbol": "DEGEN",
  "name": "Degen",
  "verdict": "CLEAN",
  "riskLevel": "CLEAN",
  "score": 20,
  "hardGate": false,
  "hardGateReason": null,
  "metrics": {
    "priceUsd": 0.0046,
    "mcap": 17170000,
    "liquidityUsd": 284200,
    "volume24h": 31700,
    "buys1h": 22,
    "sells1h": 26,
    "priceChange1h": -1
  },
  "bundler": {
    "freshPct": 29,
    "clusterPct": 0,
    "smartMoneyPct": 4.2,
    "sameBlockBuyers": 1,
    "sameBlockSupplyPct": 0.8,
    "earlyBuyers": 14,
    "top10Pct": 18.4,
    "washFlag": "OK",
    "reasons": []
  },
  "dev": {
    "creatorAddress": "0x4ed4e862860bed51a9570b96d89af5e1b0efefed",
    "currentPct": 0,
    "source": "rpc"
  },
  "cached": false,
  "latencyMs": 412,
  "generatedAt": "2026-12-22T18:30:00.000Z"
}
```

### `token_thesis` (`GET /api/thesis` — $0.01 USDC)

```json
{
  "mode": "token",
  "address": "0x4ed4e862860bed51a9570b96d89af5e1b0efefed",
  "chain": "base",
  "symbol": "DEGEN",
  "name": "Degen",
  "thesesCount": 1,
  "theses": [
    {
      "id": 412,
      "chain": "base",
      "tokenAddress": "0x4ed4e862860bed51a9570b96d89af5e1b0efefed",
      "symbol": "DEGEN",
      "narrative": "Farcaster & Base ecosystem social tipping token",
      "catalyst": "Strong organic holder distribution and high Base DEX liquidity",
      "confidence": 0.86,
      "createdAt": "2026-12-22T14:00:00.000Z"
    }
  ],
  "breakingNewsMatches": [
    {
      "headline": "Base ecosystem daily active addresses hit new high",
      "source": "CryptoNews",
      "matchScore": 0.78,
      "publishedAt": "2026-12-22T16:15:00.000Z"
    }
  ],
  "ogCheck": {
    "totalMatches": 1,
    "og": {
      "address": "0x4ed4e862860bed51a9570b96d89af5e1b0efefed",
      "symbol": "DEGEN",
      "isOg": true
    },
    "copycatsCount": 0,
    "copycats": []
  },
  "generatedAt": "2026-12-22T18:30:00.000Z"
}
```

---

## Quick Start

### 1. Inspect the 402 payment challenge with `curl` (free)

```bash
curl -i "https://api.aitrencher.xyz/api/pre-buy-check?address=0x4ed4e862860bed51a9570b96d89af5e1b0efefed&chain=base"
```

### 2. Run the MCP server with `npx`

You can run the server **without** a private key first to inspect all 6 tools safely. When a tool is called without `X402_PRIVATE_KEY`, it returns the live x402 v2 price and payment instructions without spending anything.

```bash
X402_PRIVATE_KEY=0xYOUR_BASE_USDC_WALLET_KEY npx -y trencherai-x402-mcp
```

---

## MCP Client Configuration

### Claude Desktop (`claude_desktop_config.json`)

```json
{
  "mcpServers": {
    "trencherai": {
      "command": "npx",
      "args": ["-y", "trencherai-x402-mcp"],
      "env": {
        "X402_PRIVATE_KEY": "0xYOUR_BASE_USDC_WALLET_PRIVATE_KEY",
        "X402_MAX_PRICE_USDC": "0.25"
      }
    }
  }
}
```

### Cursor (`.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "trencherai": {
      "command": "npx",
      "args": ["-y", "trencherai-x402-mcp"],
      "env": {
        "X402_PRIVATE_KEY": "0xYOUR_BASE_USDC_WALLET_PRIVATE_KEY",
        "X402_MAX_PRICE_USDC": "0.25"
      }
    }
  }
}
```

### OpenClaw

```json
{
  "mcp": {
    "servers": {
      "trencherai": {
        "command": "npx",
        "args": ["-y", "trencherai-x402-mcp"],
        "env": {
          "X402_PRIVATE_KEY": "0xYOUR_BASE_USDC_WALLET_PRIVATE_KEY",
          "X402_MAX_PRICE_USDC": "0.25"
        }
      }
    }
  }
}
```

---

## Environment Variables

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `X402_PRIVATE_KEY` | Optional* | — | Private key of a Base wallet holding USDC. Signs gasless EIP-3009 `TransferWithAuthorization` headers (`PAYMENT-SIGNATURE`). *If omitted, tools return live x402 pricing info without spending.* |
| `X402_MAX_PRICE_USDC` | Optional | `0.25` | Safety cap per call in USDC. The client refuses to sign any challenge above this amount. |
| `TRENCHERAI_API_URL` | Optional | `https://api.aitrencher.xyz` | Override base API URL. |

> **Security tip:** Use a dedicated hot wallet with a small Base USDC balance (e.g. $5–$20 USDC) for agent spending. No ETH is required for gas because x402 settlement uses EIP-3009 authorizations.

---

## Agent Skill (`SKILL.md`)

This package also includes a ready-to-drop [`SKILL.md`](./SKILL.md) for **Cursor**, **Claude Code**, and **OpenClaw** so your coding or trading agents know when and how to call TrencherAI's x402 endpoints.

## Links

- Free Telegram Bot: [@TrencherAiBot](https://t.me/TrencherAiBot)
- Website: [aitrencher.xyz](https://aitrencher.xyz)
- OpenAPI Schema: [api.aitrencher.xyz/openapi.json](https://api.aitrencher.xyz/openapi.json)
- x402 Manifest: [api.aitrencher.xyz/.well-known/x402.json](https://api.aitrencher.xyz/.well-known/x402.json)
