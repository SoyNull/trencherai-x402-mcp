---
name: trencherai-token-due-diligence
description: Deterministic token due diligence on Base, BSC or Solana using TrencherAI x402 tools. Use before any buy, swap or token recommendation.
---

# Token Due Diligence (TrencherAI)

Input: a token address and optional chain (`base` default, `bsc`, `solana`). Budget: max $0.045 USDC per token.

## Steps (run in order, do not skip)

1. `pre_buy_check` with `address`, `chain`. ($0.02)
2. `anti_bundler` with `address`, `chain`. ($0.02)
3. If `dev.creatorAddress` from step 2 is a 0x EVM address and chain is `base`: `wallet_profile` with `address=<creatorAddress>`, `chain=base`. ($0.005) Otherwise mark it `SKIPPED`.

## Verdict rules

* **BLOCK** if `pre_buy_check.verdict` is `FAIL`, or `anti_bundler.hardGate` is true, or `anti_bundler.verdict` is `HIGH_RISK` or `AVOID_CABAL`.
* **WARN** if `pre_buy_check.verdict` is `WARN`, or `anti_bundler.verdict` is `CAUTION`, or a tool failed or returned a payment message.
* **PASS** only if `pre_buy_check.verdict` is `PASS` and `anti_bundler.verdict` is `CLEAN` or `LOW_RISK`.

## Output (exactly this shape)

```
VERDICT: PASS | WARN | BLOCK
TOKEN: <symbol> <address> (<chain>)
PRE-BUY: <verdict> | <reasons joined by "; ">
ANTI-BUNDLER: <verdict> score <score> | cluster <bundler.clusterPct>% fresh <bundler.freshPct>% top10 <bundler.top10Pct>% dev <dev.currentPct>%
MARKET: mcap $<metrics.mcap> liq $<metrics.liquidityUsd> vol24h $<metrics.volume24h>
DEV WALLET: <code.accountType> txCount <nonce.txCount> USDC <balances.usdc> ETH <balances.nativeEth> | SKIPPED
COST: $<total USDC paid>
```

## Hard rules

* Only print numbers that appear in tool output. Missing field => `n/a`. Never estimate, round, or invent metrics.
* Never call a tool twice for the same token in one run.
* If `X402_PRIVATE_KEY` is missing, report the returned price and stop with `WARN`.
* This is risk data, not financial advice. Never execute a trade from this skill.
