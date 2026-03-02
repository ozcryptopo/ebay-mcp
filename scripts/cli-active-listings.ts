#!/usr/bin/env bun
/**
 * CLI wrapper for getting seller's active eBay listings (used by OpenClaw cron jobs).
 * Uses Browse API to search for the seller's items across categories.
 * Usage: bun run scripts/cli-active-listings.ts [query]
 */
import { resolve } from "path";
import { TokenManager } from "../src/lib/token-manager";

// Load production env
const envFile = Bun.file(resolve(import.meta.dir, "../.env.production.local"));
if (await envFile.exists()) {
  const text = await envFile.text();
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    process.env[key] = val;
  }
}

const config = {
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: "production" as const,
};

const seller = process.env.EBAY_PRODUCTION_USER || "jtothadub";
const query = process.argv[2] || "shoes clothing";

const tokenManager = new TokenManager(config);

try {
  const accessToken = await tokenManager.getAccessToken();

  // Search for this seller's active items using Browse API
  const params = new URLSearchParams({
    q: query,
    filter: `sellers:{${seller}}`,
    limit: "50",
  });

  const url = `https://api.ebay.com/buy/browse/v1/item_summary/search?${params}`;
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-EBAY-C-MARKETPLACE-ID": "EBAY_US",
    },
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`eBay API error (${response.status}): ${err}`);
  }

  const result = await response.json();
  const items = result.itemSummaries || [];

  const summary = items.map((i: any) => ({
    itemId: i.itemId,
    title: i.title,
    price: i.price?.value,
    currency: i.price?.currency,
    condition: i.condition,
    itemUrl: i.itemWebUrl,
  }));

  console.log(JSON.stringify({
    count: items.length,
    total: result.total || items.length,
    seller,
    items: summary,
  }, null, 2));
} catch (err: any) {
  console.error(JSON.stringify({ error: err.message }));
  process.exit(1);
}
