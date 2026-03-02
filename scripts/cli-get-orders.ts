#!/usr/bin/env bun
/**
 * CLI wrapper for getting eBay orders (used by OpenClaw cron jobs).
 * Usage: EBAY_ENV=production bun run scripts/cli-get-orders.ts [--unshipped]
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

const unshippedOnly = process.argv.includes("--unshipped");

try {
  const filter = unshippedOnly
    ? "orderfulfillmentstatus:{NOT_STARTED|IN_PROGRESS}"
    : undefined;
  const result = await client.getOrders(filter, 20);
  const orders = result.orders || [];

  if (orders.length === 0) {
    console.log(JSON.stringify({ count: 0, orders: [], message: "No orders found" }));
  } else {
    const summary = orders.map((o: any) => ({
      orderId: o.orderId,
      status: o.orderFulfillmentStatus,
      buyer: o.buyer?.username,
      total: o.pricingSummary?.total?.value,
      currency: o.pricingSummary?.total?.currency,
      items: (o.lineItems || []).map((li: any) => ({
        title: li.title,
        sku: li.sku,
        quantity: li.quantity,
        price: li.lineItemCost?.value,
      })),
      creationDate: o.creationDate,
    }));
    console.log(JSON.stringify({ count: orders.length, orders: summary }, null, 2));
  }
} catch (err: any) {
  console.error(JSON.stringify({ error: err.message }));
  process.exit(1);
}
