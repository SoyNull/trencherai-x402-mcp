# Base Pre-Buy Guard

Deterministic `shouldBuyToken(tokenAddress, chain)` gate for sniper and trading bots. Pays **$0.02 USDC** on Base via x402 v2 for `GET /api/pre-buy-check` (plus **$0.02** for `GET /api/anti-bundler` when `STRICT_BUNDLER=true`) and returns `PASS` or `BLOCK` with reasons. Any error fails closed (`BLOCK`).

## Quickstart

```bash
npm install && cp .env.example .env   # set X402_PRIVATE_KEY (Base wallet with a few USDC, no ETH needed)
npm start                              # or: node --env-file=.env index.mjs 0xTOKEN base
```

Exit code is `0` on PASS and `1` on BLOCK, so it also works from shell scripts. Requires Node 20.6+.

## Output

```json
{
  "decision": "PASS",
  "reasons": [
    "Clean anti-bundler check (CLEAN, cluster 0.0%, fresh 29%)",
    "Strong token score (82/100 >= minScore 65)"
  ],
  "spentUsd": 0.02
}
```

The raw `/api/pre-buy-check` response this is built from (abridged):

```json
{
  "address": "0x4ed4e862860bed51a9570b96d89af5e1b0efefed",
  "chain": "base",
  "verdict": "PASS",
  "reasons": ["Clean anti-bundler check (CLEAN, cluster 0.0%, fresh 29%)", "Strong token score (82/100 >= minScore 65)"],
  "config": { "maxInsiderPct": 25, "minScore": 65, "checks": ["anti-bundler", "score", "thesis"] },
  "score": { "found": true, "symbol": "DEGEN", "score": 82, "recommendation": "BUY", "entry_mcap": 17170000, "launchpad": "Clanker", "has_smart_money": 1 },
  "antiBundler": { "verdict": "CLEAN", "score": 20, "hardGate": false, "bundler": { "freshPct": 29, "clusterPct": 0, "top10Pct": 18.4 }, "dev": { "currentPct": 0 } },
  "thesis": { "mode": "token", "thesesCount": 1 },
  "checkedAt": "2026-12-22T18:30:00.000Z"
}
```

`verdict` is `PASS`, `WARN` or `FAIL`; the guard only buys on `PASS`. Anti-bundler verdicts are `CLEAN`, `LOW_RISK`, `CAUTION`, `HIGH_RISK`, `AVOID_CABAL`; strict mode blocks `HIGH_RISK`, `AVOID_CABAL` and any `hardGate`.

## Wire it into your bot

```js
import { shouldBuyToken } from "./index.mjs";

const { decision, reasons } = await shouldBuyToken(tokenAddress, "base");
if (decision !== "PASS") return console.warn("skip", tokenAddress, reasons);
await executeSwap(tokenAddress, amountIn); // your existing swap code
```

## Config

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `X402_PRIVATE_KEY` | required | Signs gasless EIP-3009 USDC authorizations |
| `X402_MAX_PRICE_USDC` | `0.05` | Refuse any single challenge above this |
| `MAX_SPEND_USDC` | `0.05` | Total cap per `shouldBuyToken()` call |
| `MAX_INSIDER_PCT` / `MIN_SCORE` | `25` / `65` | Passed to `/api/pre-buy-check` |
| `STRICT_BUNDLER` | `false` | Also call `/api/anti-bundler` |

Use a dedicated hot wallet with a small USDC balance.
