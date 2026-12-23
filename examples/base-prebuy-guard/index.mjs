// Base pre-buy guard: pay $0.02 (+ $0.02 optional) USDC via x402 before every swap.
import { x402Get } from "./x402.mjs";

const MAX_SPEND_USDC = Number(process.env.MAX_SPEND_USDC || 0.05); // hard cap per guard call
const STRICT_BUNDLER = process.env.STRICT_BUNDLER === "true";       // also call /api/anti-bundler
const BLOCKED_RISK = new Set(["HIGH_RISK", "AVOID_CABAL"]);

/** Returns { decision: "PASS" | "BLOCK", reasons, spentUsd }. Any error => BLOCK (fail closed). */
export async function shouldBuyToken(tokenAddress, chain = "base") {
  let spent = 0;
  const reasons = [];
  const pay = async (path, params) => {
    const { data, paidUsd } = await x402Get(path, params, { maxPriceUsd: MAX_SPEND_USDC - spent });
    spent += paidUsd;
    return data;
  };
  try {
    const check = await pay("/api/pre-buy-check", {
      address: tokenAddress, chain,
      maxInsiderPct: process.env.MAX_INSIDER_PCT || 25,
      minScore: process.env.MIN_SCORE || 65,
    });
    reasons.push(...(check.reasons || []));
    if (check.verdict !== "PASS") return { decision: "BLOCK", reasons: [`pre-buy-check verdict ${check.verdict}`, ...reasons], spentUsd: spent };

    if (STRICT_BUNDLER) {
      const ab = await pay("/api/anti-bundler", { address: tokenAddress, chain });
      if (ab.hardGate || BLOCKED_RISK.has(ab.verdict)) {
        return { decision: "BLOCK", reasons: [`anti-bundler ${ab.verdict}${ab.hardGateReason ? `: ${ab.hardGateReason}` : ""}`, ...(ab.bundler?.reasons || [])], spentUsd: spent };
      }
      reasons.push(`anti-bundler ${ab.verdict} (cluster ${ab.bundler?.clusterPct}%, fresh ${ab.bundler?.freshPct}%, dev ${ab.dev?.currentPct}%)`);
    }
    return { decision: "PASS", reasons, spentUsd: spent };
  } catch (err) {
    return { decision: "BLOCK", reasons: [`guard error: ${err.message}`], spentUsd: spent };
  }
}

// CLI: node index.mjs [tokenAddress] [chain]
if (import.meta.url === `file://${process.argv[1]}`) {
  const token = process.argv[2] || process.env.TOKEN_ADDRESS;
  if (!token) { console.error("Usage: node index.mjs <tokenAddress> [base|bsc|solana]"); process.exit(2); }
  const result = await shouldBuyToken(token, process.argv[3] || process.env.CHAIN || "base");
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.decision === "PASS" ? 0 : 1);
}
