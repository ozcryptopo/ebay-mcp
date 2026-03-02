#!/usr/bin/env bun
/**
 * CLI wrapper for eBay keyword search (used by OpenClaw cron jobs).
 * Usage: EBAY_ENV=production bun run scripts/cli-search.ts "nike air jordan 1"
 */
import { resolve } from "path";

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

process.env.EBAY_ENV = "production";

const { EbayClient } = await import("../src/lib/ebay-client");

const client = new EbayClient({
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: "production",
});

const query = process.argv[2];
if (!query) {
  console.error(JSON.stringify({ error: "Usage: cli-search.ts <query>" }));
  process.exit(1);
}

const limit = parseInt(process.argv[3] || "10", 10);

try {
  const result = await client.searchByKeyword(query, undefined, undefined, limit);
  const items = result.itemSummaries || [];

  const summary = items.map((i: any) => ({
    itemId: i.itemId,
    title: i.title,
    price: i.price?.value,
    currency: i.price?.currency,
    condition: i.condition,
    seller: i.seller?.username,
    itemUrl: i.itemWebUrl,
  }));

  console.log(JSON.stringify({ count: items.length, total: result.total, items: summary }, null, 2));
} catch (err: any) {
  console.error(JSON.stringify({ error: err.message }));
  process.exit(1);
}
