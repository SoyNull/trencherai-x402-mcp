# Claude Code / Cursor / OpenClaw Due Diligence

Drop-in MCP config plus a deterministic skill that makes your coding agent run `pre_buy_check` → `anti_bundler` → `wallet_profile` and return a structured **PASS / WARN / BLOCK** verdict. About **$0.045 USDC** per token.

## 1. Pick a transport

| File | Transport | Tools | Notes |
| :--- | :--- | :--- | :--- |
| [`mcp-remote.json`](./mcp-remote.json) | Remote HTTP `https://api.aitrencher.xyz/mcp` | 13 | No install. Paid tools return the x402 challenge for your own wallet/client |
| [`mcp-local-stdio.json`](./mcp-local-stdio.json) | `npx -y trencherai-x402-mcp@0.2.0` | 10 paid | Pays automatically from `X402_PRIVATE_KEY`, capped by `X402_MAX_PRICE_USDC` |

For automatic payment inside the agent, use local stdio.

## 2. Install

```bash
# Claude Code (project scope)
cp mcp-local-stdio.json /path/to/your/project/.mcp.json
# Cursor
mkdir -p .cursor && cp mcp-local-stdio.json .cursor/mcp.json
# Claude Code remote alternative
claude mcp add --transport http trencherai https://api.aitrencher.xyz/mcp
```

OpenClaw: put the `trencherai` server object under `mcp.servers` in your OpenClaw config. Replace `0xYOUR_BASE_USDC_WALLET_PRIVATE_KEY` with a dedicated hot wallet holding a few USDC on Base, and never commit it.

## 3. Add the skill

```bash
mkdir -p .claude/skills/trencherai-token-due-diligence
cp SKILL.md .claude/skills/trencherai-token-due-diligence/SKILL.md
```

Cursor: paste `SKILL.md` into `.cursor/rules/trencherai-due-diligence.mdc`.

## 4. Use it

> Run token due diligence on 0x4ed4e862860bed51a9570b96d89af5e1b0efefed on base.

```
VERDICT: PASS
TOKEN: DEGEN 0x4ed4e862860bed51a9570b96d89af5e1b0efefed (base)
PRE-BUY: PASS | Clean anti-bundler check (CLEAN, cluster 0.0%, fresh 29%); Strong token score (82/100 >= minScore 65)
ANTI-BUNDLER: CLEAN score 20 | cluster 0% fresh 29% top10 18.4% dev 0%
MARKET: mcap $17170000 liq $284200 vol24h $31700
DEV WALLET: eoa txCount 19 USDC 42.5 ETH 0.01245
COST: $0.045
```
