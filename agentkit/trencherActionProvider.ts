/**
 * TrencherAI ActionProvider for Coinbase AgentKit.
 *
 * Gives an AgentKit agent six token-safety / intelligence actions backed by the
 * TrencherAI x402 v2 API (https://api.aitrencher.xyz). Paid actions are settled
 * pay-per-call in USDC on Base through @x402/fetch; the free preview needs no wallet.
 *
 *   honeypot_check        GET /api/honeypot-check          $0.003
 *   pre_buy_check         GET /api/pre-buy-check           $0.02
 *   score_token           GET /api/score-token             $0.01
 *   anti_bundler          GET /api/anti-bundler            $0.02
 *   smart_money_activity  GET /api/smart-money/activity    $0.03
 *   free_pre_buy_check    GET /api/free/pre-buy-check      free (10 req/day per IP)
 */
import "reflect-metadata";
import { z } from "zod";
import { ActionProvider, CreateAction } from "@coinbase/agentkit";
import type { Network } from "@coinbase/agentkit";
import { x402Client } from "@x402/core/client";
import { wrapFetchWithPayment } from "@x402/fetch";
import { ExactEvmScheme } from "@x402/evm";
import type { ClientEvmSigner } from "@x402/evm";

export const TRENCHERAI_API_URL = "https://api.aitrencher.xyz";
const BASE_MAINNET = "eip155:8453";

export interface TrencherActionProviderConfig {
  /** Base account that signs USDC payments (e.g. privateKeyToAccount(process.env.X402_PRIVATE_KEY)). Not needed for free_pre_buy_check. */
  signer?: ClientEvmSigner;
  /** API base URL. Defaults to https://api.aitrencher.xyz */
  baseUrl?: string;
  /** Hard cap per paid call in USD. Default 0.05. */
  maxPriceUsd?: number;
}

const chainSchema = z.enum(["base", "bsc", "solana"]).optional().describe("Target chain (default base for 0x addresses; Solana mints are auto-detected)");

const HoneypotCheckSchema = z.object({
  token: z.string().describe("Token contract address (0x... on Base/BSC or base58 mint on Solana)"),
  chain: chainSchema,
});

const PreBuyCheckSchema = z.object({
  address: z.string().describe("Token contract address (0x... on Base/BSC or base58 mint on Solana)"),
  chain: chainSchema,
  maxInsiderPct: z.number().min(1).max(100).optional().describe("Max insider/bundler or dev supply % before FAIL (default 25)"),
  minScore: z.number().min(0).max(100).optional().describe("Minimum token score 0-100 for PASS (default 65)"),
  checks: z.string().optional().describe("Comma-separated modules: anti-bundler, score, thesis"),
});

const ScoreTokenSchema = z.object({
  address: z.string().describe("Base chain ERC-20 contract address (0x...)"),
});

const AntiBundlerSchema = z.object({
  address: z.string().describe("Token contract address (0x... on Base/BSC or base58 mint on Solana)"),
  chain: chainSchema,
  creator: z.string().optional().describe("Optional known creator/deployer address"),
});

const SmartMoneySchema = z.object({
  hours: z.number().int().min(1).max(24).optional().describe("Lookback window in hours (default 1, max 24)"),
  limit: z.number().int().min(1).max(100).optional().describe("Max results (default 20, max 100)"),
});

type Params = Record<string, string | number | undefined>;

export class TrencherActionProvider extends ActionProvider {
  private readonly baseUrl: string;
  private readonly signer?: ClientEvmSigner;
  private readonly maxAtomic: bigint;
  private paidFetch?: typeof fetch;

  constructor(config: TrencherActionProviderConfig = {}) {
    super("trencher", []);
    this.baseUrl = (config.baseUrl ?? TRENCHERAI_API_URL).replace(/\/+$/, "");
    this.signer = config.signer;
    this.maxAtomic = BigInt(Math.round((config.maxPriceUsd ?? 0.05) * 1e6));
  }

  supportsNetwork(_network: Network): boolean {
    return true;
  }

  private buildUrl(path: string, params: Params): string {
    const url = new URL(this.baseUrl + path);
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
    }
    return url.toString();
  }

  private getPaidFetch(): typeof fetch {
    if (!this.signer) {
      throw new Error("TrencherActionProvider: no signer configured. Pass a Base account holding USDC to pay x402 calls.");
    }
    if (!this.paidFetch) {
      const maxAtomic = this.maxAtomic;
      const client = new x402Client()
        .register(BASE_MAINNET, new ExactEvmScheme(this.signer))
        .registerPolicy((_version, requirements) =>
          requirements.filter((r) => {
            try {
              return BigInt(r.amount) <= maxAtomic;
            } catch {
              return false;
            }
          }),
        );
      this.paidFetch = wrapFetchWithPayment(fetch, client) as typeof fetch;
    }
    return this.paidFetch;
  }

  private async call(path: string, params: Params, paid: boolean): Promise<string> {
    try {
      const f = paid ? this.getPaidFetch() : fetch;
      const res = await f(this.buildUrl(path, params), { headers: { Accept: "application/json" } });
      const text = await res.text();
      if (res.status === 402) return JSON.stringify({ error: "Payment required or payment rejected", status: 402, detail: safeJson(text) });
      if (res.status === 429) return JSON.stringify({ error: "Free daily rate limit exceeded", status: 429, detail: safeJson(text) });
      if (res.status === 503) return JSON.stringify({ error: "Upstream data unavailable; payment was not settled (not charged)", status: 503, detail: safeJson(text) });
      if (!res.ok) return JSON.stringify({ error: `HTTP ${res.status}`, detail: safeJson(text) });
      return text;
    } catch (err) {
      return JSON.stringify({ error: (err as Error).message });
    }
  }

  @CreateAction({
    name: "honeypot_check",
    description:
      "Fast deterministic honeypot and token-safety check on Base, BSC, or Solana ($0.003 USDC on Base via x402). Returns verdict (SAFE/CAUTION/DANGER/UNKNOWN), isHoneypot, riskScore, buyTax, sellTax, liquidityUsd, and flags. Call before buying an unfamiliar token.",
    schema: HoneypotCheckSchema,
  })
  async honeypotCheck(args: z.infer<typeof HoneypotCheckSchema>): Promise<string> {
    return this.call("/api/honeypot-check", { token: args.token, chain: args.chain }, true);
  }

  @CreateAction({
    name: "pre_buy_check",
    description:
      "All-in-one pre-buy safety check on Base, BSC, or Solana ($0.02 USDC on Base via x402). Combines anti-bundler/cabal detection, dev holdings, token score, and thesis into a PASS/WARN/FAIL verdict with reasons.",
    schema: PreBuyCheckSchema,
  })
  async preBuyCheck(args: z.infer<typeof PreBuyCheckSchema>): Promise<string> {
    return this.call("/api/pre-buy-check", { ...args }, true);
  }

  @CreateAction({
    name: "score_token",
    description:
      "Deterministic 0-100 score and BUY/WATCH/SKIP recommendation for a Base token ($0.01 USDC via x402), with market cap, smart money signals, and score breakdown.",
    schema: ScoreTokenSchema,
  })
  async scoreToken(args: z.infer<typeof ScoreTokenSchema>): Promise<string> {
    return this.call("/api/score-token", { address: args.address }, true);
  }

  @CreateAction({
    name: "anti_bundler",
    description:
      "Anti-bundler and cabal check on Base, BSC, or Solana ($0.02 USDC via x402): bundler score, fresh wallet %, clustered supply %, same-block buyers, wash-trading flag, and dev holdings.",
    schema: AntiBundlerSchema,
  })
  async antiBundler(args: z.infer<typeof AntiBundlerSchema>): Promise<string> {
    return this.call("/api/anti-bundler", { ...args }, true);
  }

  @CreateAction({
    name: "smart_money_activity",
    description:
      "Recent smart money wallet activity and early buyer accumulation signals on Base ($0.03 USDC via x402), with token scores and timestamps.",
    schema: SmartMoneySchema,
  })
  async smartMoneyActivity(args: z.infer<typeof SmartMoneySchema>): Promise<string> {
    return this.call("/api/smart-money/activity", { hours: args.hours, limit: args.limit }, true);
  }

  @CreateAction({
    name: "free_pre_buy_check",
    description:
      "FREE lightweight token-safety preview (no wallet needed, 10 requests/day per IP): honeypot flag, buy/sell tax, liquidity, risk flags, and SAFE/CAUTION/DANGER verdict. Use honeypot_check ($0.003) or pre_buy_check ($0.02) for the full verdict.",
    schema: HoneypotCheckSchema,
  })
  async freePreBuyCheck(args: z.infer<typeof HoneypotCheckSchema>): Promise<string> {
    return this.call("/api/free/pre-buy-check", { token: args.token, chain: args.chain }, false);
  }
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text.slice(0, 500);
  }
}

export const trencherActionProvider = (config: TrencherActionProviderConfig = {}) => new TrencherActionProvider(config);
