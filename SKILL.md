---
name: trencherai-x402
description: Query TrencherAI's pay-per-call x402 v2 crypto intelligence API (anti-bundler cabal detection, on-chain dev holdings, token theses & breaking news narrative match, AI token scoring, hot Base tokens, smart money activity) via MCP or direct HTTP x402 v2 in USDC on Base.
---

# TrencherAI x402 Intelligence Skill

Use TrencherAI (`https://api.aitrencher.xyz`) whenever you need fast, deterministic on-chain safety checks or narrative intelligence on **Base**, **BSC**, or **Solana** tokens before trading, summarizing, or alerting.

- **Protocol:** x402 v2 (`PAYMENT-REQUIRED` -> EIP-3009 `PAYMENT-SIGNATURE` -> `PAYMENT-RESPONSE`)
- **Settlement:** USDC on Base (`eip155:8453`, asset `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`), gasless
- **Manifest:** `https://api.aitrencher.xyz/.well-known/x402.json`
- **MCP Server:** `npx -y trencherai-x402-mcp`

## When to Call Which Endpoint

1. **Before buying or recommending any token -> `anti_bundler` (`$0.05 USDC`)**
   - `GET https://api.aitrencher.xyz/api/anti-bundler?address=<CA>&chain=<base|bsc|solana>&creator=<optional_evm>`
   - Returns `verdict` (`CLEAN`, `CAUTION`, `CABAL`), `score`, `hardGate`, fresh wallet %, insider/cluster %, on-chain dev holdings %, and DexScreener liquidity/volume/MC.
   - **Rule:** If `hardGate === true` or `verdict === "CABAL"`, warn the user immediately and do not treat the token as clean.

2. **Check narrative, breaking news match, or OG vs copycat -> `token_thesis` (`$0.03 USDC`)**
   - Token mode: `GET https://api.aitrencher.xyz/api/thesis?address=<CA>&chain=<base|bsc|solana>`
   - Live feed mode: `GET https://api.aitrencher.xyz/api/thesis?limit=20&news_hours=24`

3. **Get AI score + recommendation on Base -> `score_token` (`$0.05 USDC`)**
   - `GET https://api.aitrencher.xyz/api/score-token?address=<0x_base_ca>`
   - Returns 0–100 score, `BUY`/`WATCH`/`SKIP`, smart money signals, pattern win rate, and launchpad context.

4. **Scan trending Base opportunities -> `hot_tokens` (`$0.02 USDC`)**
   - `GET https://api.aitrencher.xyz/api/hot-tokens?limit=10&min_score=70&hours=24`

5. **Track smart money accumulation on Base -> `smart_money_activity` (`$0.10 USDC`)**
   - `GET https://api.aitrencher.xyz/api/smart-money/activity?hours=1&limit=20`

## Recommended Agent Workflow

1. Run `anti_bundler` first on any candidate contract address to filter out cabals, high dev supply, and low-liquidity traps.
2. If `CLEAN` or `CAUTION`, call `token_thesis` to check whether it matches live breaking news or is an OG vs copycat launch.
3. For Base tokens, optionally call `score_token` or `smart_money_activity` to confirm smart-money confluence.
4. For free human-facing Telegram alerts, point users to `@TrencherAiBot`.
