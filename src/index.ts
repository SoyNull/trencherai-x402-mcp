#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { callX402Endpoint, type X402CallResult } from "./x402.js";

const server = new McpServer({
  name: "trencherai-x402-mcp",
  version: "0.2.0"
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
  "pre_buy_check",
  "Configurable all-in-one deterministic pre-buy safety check combining anti-bundler/cabal detection, dev holdings, token score, and thesis/narrative intelligence into a single PASS/WARN/FAIL verdict with reasons. Costs $0.02 USDC on Base via x402 v2.",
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
        "Optional chain override (defaults to base for EVM addresses, solana for base58 mints)"
      ),
    maxInsiderPct: z
      .number()
      .min(1)
      .max(100)
      .optional()
      .describe("Max allowed insider/bundler or dev supply % before FAIL (default 25)"),
    minScore: z
      .number()
      .min(0)
      .max(100)
      .optional()
      .describe("Minimum token score 0-100 required for PASS (default 65)"),
    checks: z
      .array(z.enum(["anti-bundler", "score", "thesis"]))
      .min(1)
      .optional()
      .describe("Modules to run (default all: anti-bundler, score, thesis)")
  },
  async ({ address, chain, maxInsiderPct, minScore, checks }) => {
    const res = await callX402Endpoint("/api/pre-buy-check", {
      address,
      chain,
      maxInsiderPct,
      minScore,
      checks: checks ? checks.join(",") : undefined
    });
    return formatToolResponse(res);
  }
);

server.tool(
  "anti_bundler",
  "Deterministic multichain (Base, BSC, Solana) anti-bundler, cabal cluster detection, fresh wallet %, on-chain dev holdings %, and DexScreener metrics. Costs $0.02 USDC on Base via x402 v2.",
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
  "Multichain (Base, BSC, Solana) token thesis intelligence, live breaking crypto news narrative matcher, and OG vs copycat launcher check. Pass address for token mode or omit for the live theses & breaking news feed. Costs $0.01 USDC on Base via x402 v2.",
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
  "Deterministic scored analysis of any Base chain token (0-100). Returns score, BUY/WATCH/SKIP recommendation, smart money signals, pattern win rate, and launchpad context. Costs $0.01 USDC on Base via x402 v2.",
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
  "Real-time feed of highest-scoring Base chain tokens from TrencherAI, filtered by score threshold and time window. Costs $0.005 USDC on Base via x402 v2.",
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
  "Track smart money wallet activity on Base chain memecoins, including early buyer wallets and recent accumulation movements. Costs $0.03 USDC on Base via x402 v2.",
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

server.tool(
  "url_to_markdown",
  "Convert any public HTTP/HTTPS webpage into clean Markdown with optional title/description metadata and link preservation. Deterministic and SSRF-protected. Costs $0.002 USDC on Base via x402 v2.",
  {
    url: z.string().url().describe("Public http:// or https:// URL to convert"),
    maxChars: z.number().int().min(500).max(50000).optional().describe("Max Markdown length (default 12000)"),
    includeLinks: z.boolean().optional().describe("Keep links as [text](url) (default true)"),
    includeMeta: z.boolean().optional().describe("Include title, description and canonical (default true)")
  },
  async ({ url, maxChars, includeLinks, includeMeta }) => {
    const res = await callX402Endpoint("/api/url-to-markdown", {
      url,
      maxChars,
      includeLinks: includeLinks === undefined ? undefined : String(includeLinks),
      includeMeta: includeMeta === undefined ? undefined : String(includeMeta)
    });
    return formatToolResponse(res);
  }
);

server.tool(
  "domain_intel",
  "Domain intelligence in one call: DNS records (A, AAAA, MX, TXT, NS), TLS/SSL certificate validity and days remaining, and HTTPS status plus security headers. Costs $0.002 USDC on Base via x402 v2.",
  {
    domain: z.string().min(3).describe("Public domain name, e.g. example.com (no IPs or localhost)"),
    checks: z.array(z.enum(["dns", "ssl", "http"])).min(1).optional().describe("Checks to run (default all)")
  },
  async ({ domain, checks }) => {
    const res = await callX402Endpoint("/api/domain-intel", {
      domain,
      checks: checks ? checks.join(",") : undefined
    });
    return formatToolResponse(res);
  }
);

server.tool(
  "gas_tracker",
  "Live gas price, priority fee and estimated ETH cost of a simple transfer and a swap on Base, Ethereum, Arbitrum and Optimism. Costs $0.001 USDC on Base via x402 v2.",
  {
    chains: z
      .array(z.enum(["base", "ethereum", "arbitrum", "optimism"]))
      .min(1)
      .optional()
      .describe("Chains to query (default base, ethereum, arbitrum)")
  },
  async ({ chains }) => {
    const res = await callX402Endpoint("/api/gas-tracker", {
      chains: chains ? chains.join(",") : undefined
    });
    return formatToolResponse(res);
  }
);

server.tool(
  "wallet_profile",
  "EVM wallet profile on Base, Ethereum, Arbitrum or Optimism: native ETH balance, official USDC balance, EOA vs contract detection and transaction count. Costs $0.005 USDC on Base via x402 v2.",
  {
    address: z.string().regex(/^0x[a-fA-F0-9]{40}$/).describe("EVM address (0x + 40 hex chars)"),
    chain: z.enum(["base", "ethereum", "arbitrum", "optimism"]).optional().describe("Chain (default base)"),
    include: z.array(z.enum(["balances", "code", "nonce"])).min(1).optional().describe("Sections to include (default all)")
  },
  async ({ address, chain, include }) => {
    const res = await callX402Endpoint("/api/wallet-profile", {
      address,
      chain,
      include: include ? include.join(",") : undefined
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
