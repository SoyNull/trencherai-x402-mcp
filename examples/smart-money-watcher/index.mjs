// Smart money watcher: poll /api/smart-money/activity ($0.03), pre-buy-check new tokens ($0.02),
// stop hard at MAX_SESSION_BUDGET_USDC.
import { x402Get } from "./x402.mjs";

const BUDGET = Number(process.env.MAX_SESSION_BUDGET_USDC || 0.25);
const POLL_SECONDS = Number(process.env.POLL_SECONDS || 300);
const HOURS = Number(process.env.LOOKBACK_HOURS || 6);
const LIMIT = Number(process.env.LIMIT || 25);
const MIN_ACTIVITY_SCORE = Number(process.env.MIN_ACTIVITY_SCORE || 0);

const COST = { activity: 0.03, check: 0.02 };
const seen = new Set();
let spent = 0;
const canSpend = (usd) => spent + usd <= BUDGET + 1e-9;
const log = (...a) => console.log(new Date().toISOString(), ...a);

async function pay(path, params, usd) {
  const { data, paidUsd } = await x402Get(path, params, { maxPriceUsd: Math.min(usd, BUDGET - spent) });
  spent += paidUsd;
  return data;
}

async function tick() {
  if (!canSpend(COST.activity)) return false;
  const feed = await pay("/api/smart-money/activity", { hours: HOURS, limit: LIMIT }, COST.activity);
  const fresh = (feed.activity || []).filter((t) => t.address && !seen.has(t.address.toLowerCase()) && (t.score ?? 0) >= MIN_ACTIVITY_SCORE);
  log(`activity: ${feed.count ?? 0} items, ${fresh.length} new | spent $${spent.toFixed(3)}/${BUDGET}`);

  for (const t of fresh) {
    seen.add(t.address.toLowerCase());
    if (!canSpend(COST.check)) { log("budget reached before pre-buy-check"); return false; }
    const c = await pay("/api/pre-buy-check", { address: t.address, chain: "base" }, COST.check);
    log(`${c.verdict.padEnd(4)} ${t.symbol} ${t.address} signal=${t.signal} score=${t.score} | ${(c.reasons || []).join("; ")}`);
    // Hook: if (c.verdict === "PASS") await yourBuy(t.address);
  }
  return true;
}

log(`watcher started: budget $${BUDGET}, poll ${POLL_SECONDS}s`);
while (true) {
  try {
    if (!(await tick())) break;
  } catch (err) {
    log("error:", err.message);
  }
  if (!canSpend(COST.activity)) break;
  await new Promise((r) => setTimeout(r, POLL_SECONDS * 1000));
}
log(`session budget exhausted: spent $${spent.toFixed(3)} of $${BUDGET}. Exiting.`);
