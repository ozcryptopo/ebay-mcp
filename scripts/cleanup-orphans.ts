#!/usr/bin/env bun
/**
 * Identify and delete orphaned inventory items and offers.
 * An item is "orphaned" if it has no PUBLISHED offer (i.e., no live listing).
 */

import { resolve } from 'path';
import { readFileSync, existsSync } from 'fs';

const PROJECT_ROOT = resolve(import.meta.dir, '..');
const envPath = resolve(PROJECT_ROOT, '.env.production.local');
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf-8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    process.env[trimmed.slice(0, eqIdx).trim()] = trimmed.slice(eqIdx + 1).trim();
  }
}

import { TokenManager } from '../src/lib/token-manager';

const tokenManager = new TokenManager({
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: 'production' as const,
});

const BASE = 'https://api.ebay.com';

async function api(endpoint: string, method = 'GET', body?: any) {
  const token = await tokenManager.getAccessToken();
  const res = await fetch(`${BASE}${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (res.status === 204) return {};
  const text = await res.text();
  if (!res.ok) throw new Error(`eBay ${res.status}: ${text}`);
  return text ? JSON.parse(text) : {};
}

function log(msg: string) { console.error(msg); }
async function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }

async function main() {
  // Step 1: Get all inventory items
  log('Fetching all inventory items...');
  let allItems: any[] = [];
  let offset = 0;
  while (true) {
    const res = await api(`/sell/inventory/v1/inventory_item?limit=100&offset=${offset}`);
    const items = res.inventoryItems || [];
    allItems.push(...items);
    if (items.length < 100) break;
    offset += 100;
  }
  log(`Found ${allItems.length} inventory items\n`);

  // Step 2: Check each item for published offers
  const live: any[] = [];
  const orphaned: any[] = [];

  for (const item of allItems) {
    const sku = item.sku;
    await sleep(200); // rate limit

    let offers: any[] = [];
    try {
      const res = await api(`/sell/inventory/v1/offer?sku=${encodeURIComponent(sku)}&limit=100`);
      offers = res.offers || [];
    } catch (e: any) {
      // SKU with special chars may fail — treat as orphaned
      log(`  ${sku}: offer check failed (${e.message.slice(0, 60)})`);
    }

    const publishedOffer = offers.find((o: any) => o.status === 'PUBLISHED');
    const unpublishedOffers = offers.filter((o: any) => o.status !== 'PUBLISHED');

    if (publishedOffer) {
      live.push({
        sku,
        offerId: publishedOffer.offerId,
        listingId: publishedOffer.listing?.listingId,
        unpublishedOffers: unpublishedOffers.map((o: any) => o.offerId),
      });
    } else {
      orphaned.push({
        sku,
        condition: item.condition,
        title: item.product?.title?.slice(0, 60),
        offers: offers.map((o: any) => ({ offerId: o.offerId, status: o.status })),
      });
    }
  }

  log(`\n=== LIVE (${live.length}) ===`);
  for (const l of live) {
    const extras = l.unpublishedOffers.length > 0 ? ` [+${l.unpublishedOffers.length} unpublished]` : '';
    log(`  ${l.sku} → listing ${l.listingId}${extras}`);
  }

  log(`\n=== ORPHANED (${orphaned.length}) ===`);
  for (const o of orphaned) {
    const offerInfo = o.offers.length > 0 ? ` (${o.offers.length} offers: ${o.offers.map((x: any) => x.status).join(', ')})` : ' (no offers)';
    log(`  ${o.sku} — ${o.title || 'no title'}${offerInfo}`);
  }

  // Step 3: Delete orphaned offers then inventory items
  log(`\n=== DELETING ${orphaned.length} ORPHANED ITEMS ===\n`);
  let deletedOffers = 0;
  let deletedItems = 0;
  let failedDeletes: string[] = [];

  for (const o of orphaned) {
    // Delete any offers first (inventory can't be deleted if offers exist)
    for (const offer of o.offers) {
      try {
        await api(`/sell/inventory/v1/offer/${offer.offerId}`, 'DELETE');
        deletedOffers++;
        log(`  Deleted offer ${offer.offerId} (${o.sku})`);
      } catch (e: any) {
        log(`  Failed to delete offer ${offer.offerId}: ${e.message.slice(0, 80)}`);
      }
      await sleep(200);
    }

    // Delete the inventory item
    try {
      await api(`/sell/inventory/v1/inventory_item/${encodeURIComponent(o.sku)}`, 'DELETE');
      deletedItems++;
      log(`  Deleted inventory: ${o.sku}`);
    } catch (e: any) {
      log(`  Failed to delete inventory ${o.sku}: ${e.message.slice(0, 80)}`);
      failedDeletes.push(o.sku);
    }
    await sleep(200);
  }

  // Step 4: Clean up unpublished offers on live items
  log(`\n=== CLEANING STALE OFFERS ON LIVE ITEMS ===`);
  let cleanedOffers = 0;
  for (const l of live) {
    for (const offerId of l.unpublishedOffers) {
      try {
        await api(`/sell/inventory/v1/offer/${offerId}`, 'DELETE');
        cleanedOffers++;
        log(`  Deleted stale offer ${offerId} on live item ${l.sku}`);
      } catch (e: any) {
        log(`  Failed: ${offerId} — ${e.message.slice(0, 80)}`);
      }
      await sleep(200);
    }
  }

  log(`\n========================================`);
  log(`Live items kept: ${live.length}`);
  log(`Orphaned items deleted: ${deletedItems}`);
  log(`Orphaned offers deleted: ${deletedOffers}`);
  log(`Stale offers cleaned from live items: ${cleanedOffers}`);
  if (failedDeletes.length > 0) {
    log(`Failed to delete: ${failedDeletes.join(', ')}`);
  }
  log(`========================================`);

  console.log(JSON.stringify({
    live: live.map(l => ({ sku: l.sku, listingId: l.listingId })),
    deleted: orphaned.map(o => o.sku),
    failedDeletes,
  }, null, 2));
}

main().catch(err => { console.error(`Fatal: ${err.message}`); process.exit(1); });
