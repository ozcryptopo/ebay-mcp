#!/usr/bin/env bun
/**
 * Fix the last 4 items:
 * 1. NB SNS Track Pants — recreate with new SKU (old one has "Product not found" error)
 * 2. Carhartt Newel Pant — retry (transient 500)
 * 3. Blueair Filter — recreate with new SKU + correct category 43509 (old one returns 500 on GET)
 * 4. Kamik Sierra N — retry (transient 500)
 */

import { resolve } from 'path';
import { readFileSync, existsSync, readdirSync } from 'fs';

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
      'Content-Language': 'en-US',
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

const POLICIES = {
  fulfillment: '318955549021',
  payment: '292747358021',
  return: '318955372021',
};
const R2_BASE = process.env.R2_PUBLIC_URL;

// Helper: clean up all offers for a SKU
async function cleanupOffers(sku: string) {
  try {
    const res = await api(`/sell/inventory/v1/offer?sku=${encodeURIComponent(sku)}&limit=100`);
    for (const offer of (res.offers || [])) {
      try {
        if (offer.status === 'PUBLISHED') await api(`/sell/inventory/v1/offer/${offer.offerId}/withdraw`, 'POST');
        await api(`/sell/inventory/v1/offer/${offer.offerId}`, 'DELETE');
        log(`  Cleaned offer ${offer.offerId}`);
      } catch {}
    }
  } catch {}
}

// Helper: create offer + publish
async function createAndPublish(sku: string, categoryId: string, price: number) {
  log(`  Creating offer ($${price.toFixed(2)}, cat: ${categoryId})...`);
  const offerRes = await api('/sell/inventory/v1/offer', 'POST', {
    sku,
    marketplaceId: 'EBAY_US',
    format: 'FIXED_PRICE',
    availableQuantity: 1,
    categoryId,
    listingPolicies: {
      fulfillmentPolicyId: POLICIES.fulfillment,
      paymentPolicyId: POLICIES.payment,
      returnPolicyId: POLICIES.return,
    },
    pricingSummary: { price: { value: price.toFixed(2), currency: 'USD' } },
    merchantLocationKey: 'brooklyn-home',
  });
  log(`  Offer: ${offerRes.offerId}`);

  log('  Publishing...');
  const pubRes = await api(`/sell/inventory/v1/offer/${offerRes.offerId}/publish`, 'POST');
  return pubRes;
}

// Helper: get image URLs from items folder
function getImageUrls(folder: string, r2Prefix: string): string[] {
  const dir = resolve(PROJECT_ROOT, `items/${folder}`);
  return readdirSync(dir)
    .filter(f => /\.(jpg|jpeg|png)$/i.test(f))
    .sort()
    .map(f => `${R2_BASE}/${r2Prefix}/${f}`);
}

async function main() {
  log('=== Final 4 Items ===\n');
  const results: any[] = [];
  const errors: any[] = [];

  // ========================================
  // 1. NB SNS Track Pants — fresh SKU
  // ========================================
  log('--- [1/4] NB x SNS Track Pants (fresh SKU) ---');
  const pantsSku = 'nb-sns-track-pants-l-v2';
  const pantsImages = getImageUrls('02b-nb-sns-track-pants', 'nb-sns-track-pants-l');
  try {
    // Clean old SKU offers
    await cleanupOffers('nb-sns-track-pants-l-o6p0');

    log(`  Creating inventory: ${pantsSku} (${pantsImages.length} images)...`);
    await api(`/sell/inventory/v1/inventory_item/${pantsSku}`, 'PUT', {
      availability: { shipToLocationAvailability: { quantity: 1 } },
      condition: 'USED_EXCELLENT',
      conditionDescription: 'Pre-owned in like-new condition. Tags removed but never worn outside. No flaws.',
      product: {
        title: 'New Balance x SNS Track Pants Snakeskin Blue Black Mens L Sneakersnstuff Collab',
        description: `<h2>New Balance x Sneakersnstuff Track Pants</h2>
<p><strong>Size:</strong> Men's Large</p>
<p><strong>Color:</strong> Blue/Black Snakeskin Print</p>
<p><strong>Condition:</strong> Pre-owned, like new</p>
<h3>Details</h3>
<p>New Balance x SNS (Sneakersnstuff) collaboration track pants in matching blue/black snakeskin print. Elastic waistband with drawstring, elastic ankle cuffs, NB x SNS co-branding. Made in Turkey.</p>
<p><em>Matching track jacket available separately — see our other listings.</em></p>
<h3>Condition Notes</h3>
<ul><li>Like new condition, tags removed</li><li>No stains, holes, or wear</li></ul>
<h3>Shipping</h3>
<ul><li>FREE USPS Ground Advantage shipping</li><li>Ships within 1 business day</li></ul>
<p>From a smoke-free, pet-free home.</p>`,
        aspects: {
          Brand: ['New Balance'], Size: ['L'], 'Size Type': ['Regular'],
          Department: ['Men'], Type: ['Track Pants'], Color: ['Blue'],
          Pattern: ['Animal Print'], Material: ['Nylon'],
          Style: ['Track Pants'], Inseam: ['31'],
        },
        imageUrls: pantsImages,
      },
    });
    log('  Inventory created');

    const pubRes = await createAndPublish(pantsSku, '57989', 72.00);
    const url = `https://www.ebay.com/itm/${pubRes.listingId}`;
    log(`  LIVE: ${url}\n`);
    results.push({ sku: pantsSku, listingId: pubRes.listingId, url, price: '72.00' });
  } catch (e: any) {
    log(`  FAILED: ${e.message.slice(0, 200)}\n`);
    errors.push({ sku: pantsSku, error: e.message });
  }

  await sleep(2000);

  // ========================================
  // 2. Carhartt Newel Pant — retry existing offer or create new
  // ========================================
  log('--- [2/4] Carhartt Newel Pant (retry) ---');
  try {
    // Try to publish the existing offer first
    log('  Trying existing offer 125046785011...');
    const pubRes = await api('/sell/inventory/v1/offer/125046785011/publish', 'POST');
    const url = `https://www.ebay.com/itm/${pubRes.listingId}`;
    log(`  LIVE: ${url}\n`);
    results.push({ sku: 'carhartt-newel-pant-32-pr5b', listingId: pubRes.listingId, url, price: '50.25' });
  } catch (e: any) {
    log(`  Existing offer failed: ${e.message.slice(0, 100)}`);
    // Delete and recreate
    try {
      await cleanupOffers('carhartt-newel-pant-32-pr5b');
      const pubRes = await createAndPublish('carhartt-newel-pant-32-pr5b', '11483', 50.25);
      const url = `https://www.ebay.com/itm/${pubRes.listingId}`;
      log(`  LIVE: ${url}\n`);
      results.push({ sku: 'carhartt-newel-pant-32-pr5b', listingId: pubRes.listingId, url, price: '50.25' });
    } catch (e2: any) {
      log(`  FAILED: ${e2.message.slice(0, 200)}\n`);
      errors.push({ sku: 'carhartt-newel-pant-32-pr5b', error: e2.message });
    }
  }

  await sleep(2000);

  // ========================================
  // 3. Blueair Filter — fresh SKU + correct category 43509
  // ========================================
  log('--- [3/4] Blueair Filter (fresh SKU, cat 43509) ---');
  const blueairSku = 'blueair-311-auto-filter-v2';
  const blueairImages = getImageUrls('06-blueair-filter', 'blueair-311-auto-filter-new-2');
  try {
    log(`  Creating inventory: ${blueairSku} (${blueairImages.length} images)...`);
    await api(`/sell/inventory/v1/inventory_item/${blueairSku}`, 'PUT', {
      availability: { shipToLocationAvailability: { quantity: 1 } },
      condition: 'NEW',
      conditionDescription: 'Brand new, factory sealed in original packaging.',
      product: {
        title: 'Blueair Blue Pure 311 Auto Genuine Replacement Filter Particle Carbon New Sealed',
        description: `<h2>Blueair Blue Pure 311 Auto Replacement Filter</h2>
<p><strong>Compatibility:</strong> Blue Pure 311 Auto</p>
<p><strong>Type:</strong> Particle + Carbon Combination Filter</p>
<p><strong>Condition:</strong> Brand New, Factory Sealed</p>
<h3>Details</h3>
<p>Genuine Blueair replacement filter for the Blue Pure 311 Auto air purifier. Combination Particle + Carbon filter featuring HEPASilent technology. Removes airborne particles like pollen, dust, and more, plus activated coconut carbon to remove household odors. Factory sealed with holographic authenticity sticker.</p>
<h3>Shipping</h3>
<ul><li>FREE USPS Ground Advantage shipping</li><li>Ships within 1 business day</li></ul>
<p>From a smoke-free, pet-free home.</p>`,
        aspects: {
          Brand: ['Blueair'], Type: ['HEPA Filter'],
          'Compatible Brand': ['Blueair'],
          'Compatible Model': ['Blue Pure 311 Auto'],
          MPN: ['Does Not Apply'],
        },
        imageUrls: blueairImages,
      },
    });
    log('  Inventory created');

    const pubRes = await createAndPublish(blueairSku, '43509', 25.41);
    const url = `https://www.ebay.com/itm/${pubRes.listingId}`;
    log(`  LIVE: ${url}\n`);
    results.push({ sku: blueairSku, listingId: pubRes.listingId, url, price: '25.41' });
  } catch (e: any) {
    log(`  FAILED: ${e.message.slice(0, 300)}\n`);
    errors.push({ sku: blueairSku, error: e.message });
  }

  await sleep(2000);

  // ========================================
  // 4. Kamik Sierra N — retry
  // ========================================
  log('--- [4/4] Kamik Sierra N (retry) ---');
  try {
    log('  Trying existing offer 125046791011...');
    const pubRes = await api('/sell/inventory/v1/offer/125046791011/publish', 'POST');
    const url = `https://www.ebay.com/itm/${pubRes.listingId}`;
    log(`  LIVE: ${url}\n`);
    results.push({ sku: 'kamik-sierra-n-navy-2k-u0xt', listingId: pubRes.listingId, url, price: '27.89' });
  } catch (e: any) {
    log(`  Existing offer failed: ${e.message.slice(0, 100)}`);
    try {
      await cleanupOffers('kamik-sierra-n-navy-2k-u0xt');
      const pubRes = await createAndPublish('kamik-sierra-n-navy-2k-u0xt', '57974', 27.89);
      const url = `https://www.ebay.com/itm/${pubRes.listingId}`;
      log(`  LIVE: ${url}\n`);
      results.push({ sku: 'kamik-sierra-n-navy-2k-u0xt', listingId: pubRes.listingId, url, price: '27.89' });
    } catch (e2: any) {
      log(`  FAILED: ${e2.message.slice(0, 200)}\n`);
      errors.push({ sku: 'kamik-sierra-n-navy-2k-u0xt', error: e2.message });
    }
  }

  log('\n========================================');
  log(`PUBLISHED: ${results.length}/4`);
  log(`FAILED: ${errors.length}/4`);
  log('========================================');
  if (results.length > 0) {
    log('\nLive:');
    for (const r of results) log(`  $${r.price} — ${r.url}`);
  }
  if (errors.length > 0) {
    log('\nFailed:');
    for (const e of errors) log(`  ${e.sku}: ${(e.error || '').slice(0, 150)}`);
  }
  console.log(JSON.stringify({ results, errors }, null, 2));
}

main().catch(err => { console.error(`Fatal: ${err.message}`); process.exit(1); });
