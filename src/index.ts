#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { callX402Endpoint, type X402CallResult } from "./x402.js";

const server = new McpServer({
  name: "trencherai-x402-mcp",
  version: "0.1.0"
});

function formatToolResponse(result: X402CallResult) {
  if (!result.ok) {
    return {
      isError: true,
      content: [
        {
          type: "text" as const,
          text: JSON.stringify(
            {
              error: result.message ?? `HTTP ${result.status}`,
              status: result.status,
              endpoint: result.endpoint,
              payment: result.payment,
              data: result.data
            },
            null,
            2
          )
        }
      ]
    };
  }

  const output = result.payment
    ? { _payment: result.payment, data: result.data }
    : result.data;

  return {
    content: [
      {
        type: "text" as const,
        text: typeof output === "string" ? output : JSON.stringify(output, null, 2)
      }
    ]
  };
}

server.tool(
  "anti_bundler",
  "Deterministic multichain (Base, BSC, Solana) anti-bundler, cabal cluster detection, fresh wallet %, on-chain dev holdings %, and DexScreener metrics. Costs $0.05 USDC on Base via x402 v2.",
  {
    address: z
      .string()
      .min(1)
      .describe(
        "Token contract address (EVM 0x... for Base/BSC, or Solana base58 mint address)"
      ),
    chain: z
      .enum(["base", "bsc", "solana"])
      .optional()
      .describe(
        "Optional chain override (auto-detected from address format; EVM defaults to base)"
      ),
    creator: z
      .string()
      .optional()
      .describe(
        "Optional EVM creator/deployer address for on-chain dev holdings check"
      )
  },
  async ({ address, chain, creator }) => {
    const res = await callX402Endpoint("/api/anti-bundler", {
      address,
      chain,
      creator
    });
    return formatToolResponse(res);
  }
);

server.tool(
  "token_thesis",
  "Multichain (Base, BSC, Solana) token thesis intelligence, live breaking crypto news narrative matcher, and OG vs copycat launcher check. Pass address for token mode or omit for the live theses & breaking news feed. Costs $0.03 USDC on Base via x402 v2.",
  {
    address: z
      .string()
      .optional()
      .describe(
        "Optional token contract address (EVM 0x... or Solana base58). Omit to receive the latest verified theses & breaking news feed."
      ),
    chain: z
      .enum(["base", "bsc", "solana"])
      .optional()
      .describe("Optional chain filter or override (base, bsc, solana)"),
    limit: z
      .number()
      .int()
      .min(1)
      .max(50)
      .optional()
      .describe("Max theses to return (default 20, max 50)"),
    news_hours: z
      .number()
      .int()
      .min(1)
      .max(168)
      .optional()
      .describe("Breaking news lookback window in hours (default 24, max 168)")
  },
  async ({ address, chain, limit, news_hours }) => {
    const res = await callX402Endpoint("/api/thesis", {
      address,
      chain,
      limit,
      news_hours
    });
    return formatToolResponse(res);
  }
);

server.tool(
  "score_token",
  "AI-scored analysis of any Base chain token (0-100). Returns score, BUY/WATCH/SKIP recommendation, smart money signals, pattern win rate, and launchpad context. Costs $0.05 USDC on Base via x402 v2.",
  {
    address: z
      .string()
      .min(1)
      .describe("Base chain ERC-20 contract address (0x + 40 hex chars)")
  },
  async ({ address }) => {
    const res = await callX402Endpoint("/api/score-token", { address });
    return formatToolResponse(res);
  }
);

server.tool(
  "hot_tokens",
  "Real-time feed of highest-scoring Base chain tokens from TrencherAI, filtered by score threshold and time window. Costs $0.02 USDC on Base via x402 v2.",
  {
    limit: z
      .number()
      .int()
      .min(1)
      .max(50)
      .optional()
      .describe("Max tokens to return (default 10, max 50)"),
    min_score: z
      .number()
      .int()
      .min(0)
      .max(100)
      .optional()
      .describe("Minimum score threshold (default 70)"),
    hours: z
      .number()
      .int()
      .min(1)
      .max(168)
      .optional()
      .describe("Lookback window in hours (default 24, max 168)")
  },
  async ({ limit, min_score, hours }) => {
    const res = await callX402Endpoint("/api/hot-tokens", {
      limit,
      min_score,
      hours
    });
    return formatToolResponse(res);
  }
);

server.tool(
  "smart_money_activity",
  "Track smart money wallet activity on Base chain memecoins, including early buyer wallets and recent accumulation movements. Costs $0.10 USDC on Base via x402 v2.",
  {
    hours: z
      .number()
      .int()
      .min(1)
      .max(24)
      .optional()
      .describe("Lookback window in hours (default 1, max 24)"),
    limit: z
      .number()
      .int()
      .min(1)
      .max(100)
      .optional()
      .describe("Max results (default 20, max 100)")
  },
  async ({ hours, limit }) => {
    const res = await callX402Endpoint("/api/smart-money/activity", {
      hours,
      limit
    });
    return formatToolResponse(res);
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("[trencherai-x402-mcp] fatal:", err);
  process.exit(1);
});
