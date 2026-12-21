# trencherai-x402-mcp

Zero-signup, pay-per-call **Model Context Protocol (MCP)** server and agent skill for **[TrencherAI](https://aitrencher.xyz)** on-chain crypto intelligence endpoints at `https://api.aitrencher.xyz`.

Powered by **[x402 v2](https://www.x402.org/)** with gasless EIP-3009 USDC settlement on **Base** (`eip155:8453`). No API keys, no subscriptions, no rate-limit tiers — agents pay only for the exact calls they make.

> Want free real-time Telegram alerts for traders? Use **[@TrencherAiBot](https://t.me/TrencherAiBot)** on Telegram (free for all users).

---

## Tools & Pricing (USDC on Base)

| MCP Tool | Endpoint | Price (Base USDC) | Chains | What It Returns |
| :--- | :--- | :---: | :--- | :--- |
| `anti_bundler` | `GET /api/anti-bundler` | **$0.05** | Base, BSC, Solana | Anti-bundler score, `CLEAN`/`CAUTION`/`CABAL` verdict, `hardGate`, fresh wallet %, cluster %, on-chain dev holdings %, DexScreener metrics |
| `token_thesis` | `GET /api/thesis` | **$0.03** | Base, BSC, Solana | Verified token theses, breaking news narrative match, OG vs copycat launcher check, or live feed mode (omit `address`) |
| `score_token` | `GET /api/score-token` | **$0.05** | Base | 0–100 AI score, `BUY`/`WATCH`/`SKIP` recommendation, smart money signals, pattern win rate, launchpad context |
| `hot_tokens` | `GET /api/hot-tokens` | **$0.02** | Base | Top-scoring Base tokens filtered by `min_score`, `hours`, and `limit` |
| `smart_money_activity` | `GET /api/smart-money/activity` | **$0.10** | Base | Recent smart money wallet entries and accumulation movements on Base |

Discovery manifest: [`https://api.aitrencher.xyz/.well-known/x402.json`](https://api.aitrencher.xyz/.well-known/x402.json)

---

## Quick Start

### 1. Inspect the 402 payment challenge with `curl` (free)

```bash
curl -i "https://api.aitrencher.xyz/api/anti-bundler?address=0x4ed4e862860bed51a9570b96d89af5e1b0efefed&chain=base"
```

### 2. Run the MCP server with `npx`

You can run the server **without** a private key first to inspect all 5 tools safely. When a tool is called without `X402_PRIVATE_KEY`, it returns the live x402 v2 price and payment instructions without spending anything.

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
- x402 Manifest: [api.aitrencher.xyz/.well-known/x402.json](https://api.aitrencher.xyz/.well-known/x402.json)
