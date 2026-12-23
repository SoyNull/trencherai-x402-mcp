// Minimal x402 v2 client (exact scheme, USDC on Base, gasless EIP-3009).
// Same flow as the trencherai-x402-mcp server: GET -> 402 PAYMENT-REQUIRED -> sign -> retry with PAYMENT-SIGNATURE.
import { randomBytes } from "node:crypto";
import { privateKeyToAccount } from "viem/accounts";

const API = (process.env.TRENCHERAI_API_URL || "https://api.aitrencher.xyz").replace(/\/+$/, "");
const BASE_USDC = "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913";
const b64 = (o) => Buffer.from(JSON.stringify(o), "utf8").toString("base64");
const unb64 = (s) => { try { return JSON.parse(Buffer.from(s, "base64").toString("utf8")); } catch { return null; } };

/** Calls a TrencherAI endpoint, paying via x402 if required. Returns { data, paidUsd }. */
export async function x402Get(path, params = {}, { maxPriceUsd = Number(process.env.X402_MAX_PRICE_USDC || 0.05) } = {}) {
  const url = new URL(API + path);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") url.searchParams.set(k, String(v));

  const first = await fetch(url, { headers: { Accept: "application/json" } });
  if (first.status !== 402) {
    if (!first.ok) throw new Error(`${path} -> HTTP ${first.status}: ${await first.text()}`);
    return { data: await first.json(), paidUsd: 0 };
  }

  const challenge = unb64(first.headers.get("payment-required") || "") ?? (await first.json());
  const accepted = (challenge.accepts || []).find(
    (a) => a.scheme === "exact" && a.network === "eip155:8453" && a.asset.toLowerCase() === BASE_USDC
  );
  if (!accepted) throw new Error("No exact USDC-on-Base option in x402 challenge");
  const priceUsd = Number(accepted.amount) / 1e6;
  const envCap = Number(process.env.X402_MAX_PRICE_USDC || Infinity);
  if (!(priceUsd <= Math.min(maxPriceUsd, envCap))) throw new Error(`Refusing to pay $${priceUsd} for ${path} (cap $${Math.min(maxPriceUsd, envCap)})`);

  const key = (process.env.X402_PRIVATE_KEY || "").trim();
  if (!/^0x[0-9a-fA-F]{64}$/.test(key)) throw new Error("Set X402_PRIVATE_KEY (0x + 64 hex) to a Base wallet holding USDC");
  const account = privateKeyToAccount(key);
  const now = Math.floor(Date.now() / 1000);
  const authorization = {
    from: account.address, to: accepted.payTo, value: accepted.amount,
    validAfter: String(now - 600), validBefore: String(now + (accepted.maxTimeoutSeconds ?? 60)),
    nonce: `0x${randomBytes(32).toString("hex")}`,
  };
  const signature = await account.signTypedData({
    domain: { name: accepted.extra?.name ?? "USD Coin", version: accepted.extra?.version ?? "2", chainId: 8453, verifyingContract: accepted.asset },
    types: { TransferWithAuthorization: [
      { name: "from", type: "address" }, { name: "to", type: "address" }, { name: "value", type: "uint256" },
      { name: "validAfter", type: "uint256" }, { name: "validBefore", type: "uint256" }, { name: "nonce", type: "bytes32" },
    ] },
    primaryType: "TransferWithAuthorization",
    message: { ...authorization, value: BigInt(authorization.value), validAfter: BigInt(authorization.validAfter), validBefore: BigInt(authorization.validBefore) },
  });

  const paid = await fetch(url, { headers: {
    Accept: "application/json",
    "PAYMENT-SIGNATURE": b64({ x402Version: 2, resource: challenge.resource ?? { url: url.toString() }, accepted, payload: { signature, authorization } }),
  } });
  if (!paid.ok) throw new Error(`${path} payment failed -> HTTP ${paid.status}: ${await paid.text()}`);
  return { data: await paid.json(), paidUsd: priceUsd };
}
