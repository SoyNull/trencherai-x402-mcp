import { randomBytes } from "node:crypto";
import { privateKeyToAccount } from "viem/accounts";

export const DEFAULT_API_BASE = "https://api.aitrencher.xyz";
const BASE_USDC_ADDRESS = "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913";

export interface X402AcceptOption {
  scheme: string;
  network: string;
  amount: string;
  asset: string;
  payTo: string;
  maxTimeoutSeconds?: number;
  extra?: {
    name?: string;
    version?: string;
    [key: string]: unknown;
  };
}

export interface X402Resource {
  url: string;
  description?: string;
  mimeType?: string;
}

export interface X402PaymentRequired {
  x402Version: number;
  error?: string;
  resource?: X402Resource;
  accepts: X402AcceptOption[];
  extensions?: Record<string, unknown>;
}

export interface X402CallResult {
  ok: boolean;
  status: number;
  paid: boolean;
  endpoint: string;
  data?: unknown;
  payment?: {
    network: string;
    asset: string;
    amountAtomic: string;
    amountUsd: string;
    payTo: string;
    payer?: string;
    txHash?: string;
  };
  message?: string;
}

function decodeBase64Json<T>(raw: string): T | null {
  try {
    const text = Buffer.from(raw, "base64").toString("utf8");
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

function parseChainId(network: string): number {
  if (network.startsWith("eip155:")) {
    const id = Number.parseInt(network.slice("eip155:".length), 10);
    if (Number.isFinite(id) && id > 0) return id;
  }
  if (network === "base") return 8453;
  throw new Error(`Unsupported EVM network in x402 challenge: ${network}`);
}

function formatUsdc(atomic: string): string {
  const n = Number(atomic);
  if (!Number.isFinite(n)) return atomic;
  return `$${(n / 1_000_000).toFixed(n % 10_000 === 0 ? 2 : 4)} USDC`;
}

function pickUsdcAccept(accepts: X402AcceptOption[]): X402AcceptOption {
  const usdc = accepts.find(
    (a) =>
      a.scheme === "exact" &&
      a.network === "eip155:8453" &&
      a.asset.toLowerCase() === BASE_USDC_ADDRESS
  );
  if (usdc) return usdc;
  const exactEvm = accepts.find(
    (a) => a.scheme === "exact" && a.network.startsWith("eip155:")
  );
  if (exactEvm) return exactEvm;
  throw new Error("No supported exact EVM payment option in x402 challenge.");
}

function normalizePrivateKey(raw: string): `0x${string}` {
  const trimmed = raw.trim();
  const hex = trimmed.startsWith("0x") ? trimmed : `0x${trimmed}`;
  if (!/^0x[0-9a-fA-F]{64}$/.test(hex)) {
    throw new Error(
      "X402_PRIVATE_KEY must be a 32-byte hex private key (64 hex chars, optional 0x prefix)."
    );
  }
  return hex as `0x${string}`;
}

export async function callX402Endpoint(
  path: string,
  queryParams: Record<string, string | number | undefined> = {}
): Promise<X402CallResult> {
  const baseUrl = (process.env.TRENCHERAI_API_URL || DEFAULT_API_BASE).replace(/\/+$/, "");
  const url = new URL(`${baseUrl}${path}`);
  for (const [k, v] of Object.entries(queryParams)) {
    if (v !== undefined && v !== "") {
      url.searchParams.set(k, String(v));
    }
  }

  const initialRes = await fetch(url.toString(), {
    method: "GET",
    headers: { Accept: "application/json" }
  });

  if (initialRes.status !== 402) {
    const bodyText = await initialRes.text();
    let parsed: unknown = bodyText;
    try {
      parsed = JSON.parse(bodyText);
    } catch {
      // keep raw text
    }
    return {
      ok: initialRes.ok,
      status: initialRes.status,
      paid: false,
      endpoint: url.toString(),
      data: parsed
    };
  }

  // Parse x402 v2 PAYMENT-REQUIRED header (fallback to JSON body if needed)
  const prHeader = initialRes.headers.get("payment-required");
  let challenge: X402PaymentRequired | null = prHeader
    ? decodeBase64Json<X402PaymentRequired>(prHeader)
    : null;

  if (!challenge) {
    try {
      challenge = (await initialRes.json()) as X402PaymentRequired;
    } catch {
      return {
        ok: false,
        status: 402,
        paid: false,
        endpoint: url.toString(),
        message: "Received HTTP 402 but could not parse x402 payment challenge."
      };
    }
  }

  const accepted = pickUsdcAccept(challenge.accepts || []);
  const priceDisplay = formatUsdc(accepted.amount);
  const rawKey = process.env.X402_PRIVATE_KEY;

  if (!rawKey || !rawKey.trim()) {
    return {
      ok: false,
      status: 402,
      paid: false,
      endpoint: url.toString(),
      payment: {
        network: accepted.network,
        asset: accepted.asset,
        amountAtomic: accepted.amount,
        amountUsd: priceDisplay,
        payTo: accepted.payTo
      },
      message: [
        `Payment required (${priceDisplay} on Base / ${accepted.network}) for ${url.pathname}.`,
        "X402_PRIVATE_KEY is not configured in the MCP server environment, so no payment was signed.",
        "To enable automatic pay-per-call x402 v2 settlement, set X402_PRIVATE_KEY to a Base wallet funded with USDC (gasless EIP-3009 authorization; no ETH needed for settlement).",
        `Discovery manifest: ${baseUrl}/.well-known/x402.json`
      ].join("\n")
    };
  }

  // Optional per-call USD cap guard (default $0.25 USDC)
  const maxUsdEnv = process.env.X402_MAX_PRICE_USDC;
  const maxUsd = maxUsdEnv ? Number(maxUsdEnv) : 0.25;
  const callUsd = Number(accepted.amount) / 1_000_000;
  if (
    accepted.asset.toLowerCase() === BASE_USDC_ADDRESS &&
    Number.isFinite(maxUsd) &&
    Number.isFinite(callUsd) &&
    callUsd > maxUsd
  ) {
    return {
      ok: false,
      status: 402,
      paid: false,
      endpoint: url.toString(),
      payment: {
        network: accepted.network,
        asset: accepted.asset,
        amountAtomic: accepted.amount,
        amountUsd: priceDisplay,
        payTo: accepted.payTo
      },
      message: `Refused to pay ${priceDisplay}: exceeds X402_MAX_PRICE_USDC cap ($${maxUsd.toFixed(2)}). Increase X402_MAX_PRICE_USDC to allow this call.`
    };
  }

  const account = privateKeyToAccount(normalizePrivateKey(rawKey));
  const chainId = parseChainId(accepted.network);
  const nowSec = Math.floor(Date.now() / 1000);
  const validAfter = String(nowSec - 600);
  const validBefore = String(nowSec + (accepted.maxTimeoutSeconds ?? 60));
  const nonce = `0x${randomBytes(32).toString("hex")}` as `0x${string}`;

  const signature = await account.signTypedData({
    domain: {
      name: accepted.extra?.name ?? "USD Coin",
      version: accepted.extra?.version ?? "2",
      chainId,
      verifyingContract: accepted.asset as `0x${string}`
    },
    types: {
      TransferWithAuthorization: [
        { name: "from", type: "address" },
        { name: "to", type: "address" },
        { name: "value", type: "uint256" },
        { name: "validAfter", type: "uint256" },
        { name: "validBefore", type: "uint256" },
        { name: "nonce", type: "bytes32" }
      ]
    },
    primaryType: "TransferWithAuthorization",
    message: {
      from: account.address,
      to: accepted.payTo as `0x${string}`,
      value: BigInt(accepted.amount),
      validAfter: BigInt(validAfter),
      validBefore: BigInt(validBefore),
      nonce
    }
  });

  const paymentPayload = {
    x402Version: 2,
    resource: challenge.resource ?? {
      url: url.toString(),
      mimeType: "application/json"
    },
    accepted,
    payload: {
      signature,
      authorization: {
        from: account.address,
        to: accepted.payTo,
        value: accepted.amount,
        validAfter,
        validBefore,
        nonce
      }
    }
  };

  const paymentSignatureHeader = Buffer.from(
    JSON.stringify(paymentPayload),
    "utf8"
  ).toString("base64");

  const paidRes = await fetch(url.toString(), {
    method: "GET",
    headers: {
      Accept: "application/json",
      "PAYMENT-SIGNATURE": paymentSignatureHeader
    }
  });

  const prRespHeader = paidRes.headers.get("payment-response");
  const receipt = prRespHeader
    ? decodeBase64Json<{ transaction?: string; txHash?: string }>(prRespHeader)
    : null;

  const bodyText = await paidRes.text();
  let parsed: unknown = bodyText;
  try {
    parsed = JSON.parse(bodyText);
  } catch {
    // keep raw text
  }

  return {
    ok: paidRes.ok,
    status: paidRes.status,
    paid: paidRes.ok,
    endpoint: url.toString(),
    data: parsed,
    payment: {
      network: accepted.network,
      asset: accepted.asset,
      amountAtomic: accepted.amount,
      amountUsd: priceDisplay,
      payTo: accepted.payTo,
      payer: account.address,
      txHash: receipt?.transaction ?? receipt?.txHash
    }
  };
}
