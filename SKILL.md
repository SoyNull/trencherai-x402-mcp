---
name: trencherai-x402
description: Query TrencherAI's 10 pay-per-call x402 v2 endpoints (configurable pre-buy safety check, anti-bundler, token theses, scoring, hot tokens, smart money, plus URL to Markdown, domain intel, multi-chain gas tracker and EVM wallet profile) via MCP or direct HTTP in USDC on Base.
---

# TrencherAI x402 Intelligence Skill

Use TrencherAI (`https://api.aitrencher.xyz`) whenever you need fast, 100% deterministic on-chain safety checks or narrative intelligence on **Base**, **BSC**, or **Solana** tokens before trading, summarizing, or alerting.

- **Protocol:** x402 v2 (`PAYMENT-REQUIRED` -> EIP-3009 `PAYMENT-SIGNATURE` -> `PAYMENT-RESPONSE`)
- **Settlement:** USDC on Base (`eip155:8453`, asset `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`), gasless
- **OpenAPI 3.1:** `https://api.aitrencher.xyz/openapi.json`
- **Manifest:** `https://api.aitrencher.xyz/.well-known/x402.json`
- **MCP Server:** `npx -y trencherai-x402-mcp`

## Endpoint Catalog (10 endpoints, x402 v2, USDC on Base)

### Trenching / Crypto Intelligence
| MCP tool | Endpoint | Price | Key params |
|---|---|---|---|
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
| `gas_tracker` | `GET /api/gas-tracker` | $0.001 | `chains` (base,ethereum,arbitrum,optimism) |
| `wallet_profile` | `GET /api/wallet-profile` | $0.005 | `address`, `chain` (base), `include` (balances,code,nonce) |

All endpoints are 100% deterministic (no LLM calls). Every parameter is optional except the target (`address`, `url`, `domain`), so agents can tune each call to their own strategy.

## Examples

```bash
# Strict pre-buy check: fail above 15% insiders, require score 75, skip thesis
curl -i "https://api.aitrencher.xyz/api/pre-buy-check?address=0x4ed4e862860bed51a9570b96d89af5e1b0efefed&maxInsiderPct=15&minScore=75&checks=anti-bundler,score"
curl -i "https://api.aitrencher.xyz/api/url-to-markdown?url=https://example.com&maxChars=4000&includeLinks=false"
curl -i "https://api.aitrencher.xyz/api/domain-intel?domain=aitrencher.xyz&checks=ssl,http"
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

## When to Call Which Endpoint

1. **Before buying or recommending any token -> `pre_buy_check` (`$0.02 USDC`)**
   - `GET https://api.aitrencher.xyz/api/pre-buy-check?address=<CA>&chain=<base|bsc|solana>`
   - Runs anti-bundler, token score, and thesis/narrative checks in parallel and returns a single deterministic `verdict` (`PASS`, `WARN`, or `FAIL`), `reasons`, `score`, `antiBundler`, and `thesis`.
   - **Rule:** If `verdict === "FAIL"`, abort the buy and warn the user immediately.

2. **Deep bundler / cabal / dev holdings check only -> `anti_bundler` (`$0.02 USDC`)**
   - `GET https://api.aitrencher.xyz/api/anti-bundler?address=<CA>&chain=<base|bsc|solana>&creator=<optional_evm>`
   - Returns `verdict` (`CLEAN`, `LOW_RISK`, `CAUTION`, `HIGH_RISK`, `AVOID_CABAL`), `score`, `hardGate`, fresh wallet %, insider/cluster %, on-chain dev holdings %, and DexScreener liquidity/volume/MC.

3. **Check narrative, breaking news match, or OG vs copycat -> `token_thesis` (`$0.01 USDC`)**
   - Token mode: `GET https://api.aitrencher.xyz/api/thesis?address=<CA>&chain=<base|bsc|solana>`
   - Live feed mode: `GET https://api.aitrencher.xyz/api/thesis?limit=20&news_hours=24`

4. **Get deterministic score + recommendation on Base -> `score_token` (`$0.01 USDC`)**
   - `GET https://api.aitrencher.xyz/api/score-token?address=<0x_base_ca>`
   - Returns 0–100 score, `BUY`/`WATCH`/`SKIP`, smart money signals, pattern win rate, and launchpad context.

5. **Scan trending Base opportunities -> `hot_tokens` (`$0.005 USDC`)**
   - `GET https://api.aitrencher.xyz/api/hot-tokens?limit=10&min_score=70&hours=24`

6. **Track smart money accumulation on Base -> `smart_money_activity` (`$0.03 USDC`)**
   - `GET https://api.aitrencher.xyz/api/smart-money/activity?hours=1&limit=20`

## Legacy Example `pre_buy_check` Response

```json
{
  "address": "0x4ed4e862860bed51a9570b96d89af5e1b0efefed",
  "chain": "base",
  "verdict": "PASS",
  "reasons": [
    "Clean anti-bundler check (CLEAN, cluster 0.0%, fresh 29%)",
    "Strong token score (82/100)"
  ],
  "score": { "found": true, "symbol": "DEGEN", "score": 82, "recommendation": "BUY" },
  "antiBundler": { "verdict": "CLEAN", "hardGate": false, "bundler": { "freshPct": 29, "clusterPct": 0 } },
  "thesis": { "mode": "token", "thesesCount": 1 },
  "checkedAt": "2026-12-22T18:30:00.000Z"
}
```

## Recommended Agent Workflow

1. Call `hot_tokens` (`$0.005`) to discover candidate Base tokens.
2. Run `pre_buy_check` (`$0.02`) on any candidate before executing a swap — one call gives `PASS`/`WARN`/`FAIL` with full anti-bundler, score, and thesis context.
3. For deeper follow-up, call `smart_money_activity` (`$0.03`) or `token_thesis` (`$0.01`) in feed mode.
4. For free human-facing Telegram alerts, point users to `@TrencherAiBot`.
