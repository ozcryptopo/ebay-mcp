#!/usr/bin/env bun
/**
 * fix-and-publish.ts — Fix condition codes, aspects, and republish all offers
 *
 * Fixes:
 * 1. Condition codes → use eBay numeric IDs (1000=New, 1500=New Other, 3000=Pre-owned)
 * 2. Color aspect → single value only
 * 3. Missing required aspects per category
 * 4. NB x SNS jacket condition serialization
 */

import { resolve } from 'path';
import { readFileSync, existsSync } from 'fs';

const PROJECT_ROOT = resolve(import.meta.dir, '..');

// Load env
const envFile = Bun.file(resolve(PROJECT_ROOT, '.env.production.local'));
if (await envFile.exists()) {
  const text = await envFile.text();
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    process.env[trimmed.slice(0, eqIdx).trim()] = trimmed.slice(eqIdx + 1).trim();
  }
}

import { TokenManager } from '../src/lib/token-manager';

const config = {
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: 'production' as const,
};

const tokenManager = new TokenManager(config);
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

// Items that need fixing - SKU, offerId, and what to fix
interface FixItem {
  sku: string;
  offerId: string;
  condition: string;           // eBay condition enum string
  conditionId: number;         // eBay numeric condition ID
  conditionDescription: string;
  aspects: Record<string, string[]>;
  categoryId?: string;         // Override category if needed
}

const fixes: FixItem[] = [
  {
    sku: 'polo-rl-sailboat-shirt-l-nmnd',
    offerId: '125042249011',
    condition: 'USED_EXCELLENT',
    conditionId: 3000,
    conditionDescription: 'Pre-owned in excellent condition. Light wrinkling from storage. No stains, holes, or damage.',
    aspects: { Brand: ['Polo Ralph Lauren'], Size: ['L'], Department: ['Men'], Type: ['Camp Shirt'], Color: ['White'], Pattern: ['Novelty Print'], 'Sleeve Length': ['Short Sleeve'], Material: ['Cotton'], Style: ['Camp Shirt'] },
  },
  {
    sku: 'nb-sns-track-jacket-l-nwt-nwdo',
    offerId: '', // needs new inventory + offer
    condition: 'NEW_WITH_TAGS',
    conditionId: 1000,
    conditionDescription: 'Brand new with original tags attached. Never worn.',
    aspects: { Brand: ['New Balance'], Size: ['L'], Department: ['Men'], Type: ['Track Jacket'], Color: ['Blue'], Pattern: ['Animal Print'], 'Closure Type': ['Full Zip'], Material: ['Nylon'], Style: ['Track Jacket'] },
  },
  {
    sku: 'nb-sns-track-pants-l-o6p0',
    offerId: '125042351011',
    condition: 'USED_EXCELLENT',
    conditionId: 3000,
    conditionDescription: 'Pre-owned in like-new condition. Tags removed but never worn outside. No flaws.',
    aspects: { Brand: ['New Balance'], Size: ['L'], Department: ['Men'], Type: ['Track Pants'], Color: ['Blue'], Pattern: ['Animal Print'], Material: ['Nylon'], Style: ['Track Pants'] },
    categoryId: '57989',
  },
  {
    sku: 'desert-camo-cargo-shorts-m-ooxl',
    offerId: '125042424011',
    condition: 'USED_EXCELLENT',
    conditionId: 3000,
    conditionDescription: 'Pre-owned in excellent condition. No stains, holes, or damage.',
    aspects: { Size: ['M'], Department: ['Men'], Type: ['Cargo Shorts'], Color: ['Brown'], Pattern: ['Camouflage'], Style: ['Cargo'] },
  },
  {
    sku: 'assc-reversible-mesh-shorts-l-p0ey',
    offerId: '125042452011',
    condition: 'USED_GOOD',
    conditionId: 3000,
    conditionDescription: 'Pre-owned in good condition. Normal wash wear. No holes or major flaws.',
    aspects: { Brand: ['Anti Social Social Club'], Size: ['L'], Department: ['Men'], Type: ['Athletic Shorts'], Color: ['Black'], Pattern: ['Floral'], Material: ['Polyester'], Style: ['Athletic'] },
  },
  {
    sku: 'carhartt-newel-pant-32-pr5b',
    offerId: '125042533011',
    condition: 'USED_GOOD',
    conditionId: 3000,
    conditionDescription: 'Pre-owned in good condition. Normal denim wear and fading consistent with use.',
    aspects: { Brand: ['Carhartt WIP'], 'Waist Size': ['32'], Department: ['Men'], Type: ['Jeans'], Color: ['Blue'], Style: ['Relaxed'], 'Closure Type': ['Button Fly'], Material: ['Denim'] },
  },
  {
    sku: 'blueair-311-auto-filter-new-2-q3j4',
    offerId: '125042579011',
    condition: 'NEW',
    conditionId: 1000,
    conditionDescription: 'Brand new, factory sealed in original packaging.',
    aspects: { Brand: ['Blueair'], Type: ['Replacement Filter'], 'Compatible Brand': ['Blueair'], 'Compatible Model': ['Blue Pure 311 Auto'] },
    categoryId: '171827', // Home Air Purifier Parts
  },
  {
    sku: 'nike-killshot-og-sp-11-ql8d',
    offerId: '125042658011',
    condition: 'USED_GOOD',
    conditionId: 3000,
    conditionDescription: 'Pre-owned in good condition. Normal wear. Includes original Nike box.',
    aspects: { Brand: ['Nike'], 'US Shoe Size': ['11'], Department: ['Men'], Model: ['Killshot OG SP'], Color: ['White'], Style: ['CU9180-100'], Type: ['Athletic Shoes'] },
  },
  {
    sku: 'keen-newport-kids-3-nwob-qyi1',
    offerId: '125042740011',
    condition: 'NEW_OTHER',
    conditionId: 1500,
    conditionDescription: 'New without original box. Never worn.',
    aspects: { Brand: ['KEEN'], 'US Shoe Size': ['3'], Department: ['Unisex Kids'], Model: ['Newport H2'], Color: ['Blue'], Type: ['Sandals'], Style: ['Sport Sandals'] },
  },
  {
    sku: 'nike-air-flight-89-11-re1a',
    offerId: '125042913011',
    condition: 'USED_ACCEPTABLE',
    conditionId: 3000,
    conditionDescription: 'Pre-owned in fair condition. Visible wear on upper and outsole. Includes original Nike box.',
    aspects: { Brand: ['Nike'], 'US Shoe Size': ['11'], Department: ['Men'], Model: ['Air Flight 89'], Color: ['White'], Style: ['CN5668-101'], Type: ['Athletic Shoes'] },
  },
  {
    sku: 'adidas-stan-smith-green-11-rs5h',
    offerId: '125042983011',
    condition: 'USED_GOOD',
    conditionId: 3000,
    conditionDescription: 'Pre-owned with normal wear. Some scuffing and sole yellowing. Includes original Adidas box.',
    aspects: { Brand: ['adidas'], 'US Shoe Size': ['11'], Department: ['Men'], Model: ['Stan Smith'], Color: ['White'], Type: ['Athletic Shoes'], Style: ['Stan Smith'], Material: ['Leather'] },
  },
  {
    sku: 'fly-london-shod-chelsea-eu44-s18g',
    offerId: '125043024011',
    condition: 'USED_EXCELLENT',
    conditionId: 3000,
    conditionDescription: 'Pre-owned in excellent condition. Worn only 1-2 times. Minimal wear. Includes original Fly London box.',
    aspects: { Brand: ['Fly London'], 'US Shoe Size': ['11'], 'EU Shoe Size': ['44'], Department: ['Men'], Model: ['SHOD107FLY'], Color: ['Brown'], Type: ['Chelsea Boots'], Material: ['Suede'], Style: ['Chelsea'] },
  },
  {
    sku: 'nb-550-bb550pb1-white-11-sgya',
    offerId: '125043113011',
    condition: 'USED_GOOD',
    conditionId: 3000,
    conditionDescription: 'Pre-owned in good condition. Some outsole wear and minor scuffing. Includes original box.',
    aspects: { Brand: ['New Balance'], 'US Shoe Size': ['11'], Department: ['Men'], Model: ['550'], Color: ['White'], Style: ['BB550PB1'], Type: ['Athletic Shoes'] },
  },
  {
    sku: 'see-kai-run-atlas-ii-wp-13k-swjo',
    offerId: '125043182011',
    condition: 'USED_GOOD',
    conditionId: 3000,
    conditionDescription: 'Pre-owned in good condition. Normal wear on outsole.',
    aspects: { Brand: ['See Kai Run'], 'US Shoe Size': ['13'], Department: ['Unisex Kids'], Model: ['Atlas II WP'], Color: ['Blue'], Type: ['Winter Boots'], Style: ['Winter Boots'] },
  },
  {
    sku: 'plae-ty-raven-camo-8y-t9co',
    offerId: '125043227011',
    condition: 'USED_GOOD',
    conditionId: 3000,
    conditionDescription: 'Pre-owned in good condition. Normal wear. Includes original PLAE box.',
    aspects: { Brand: ['PLAE'], 'US Shoe Size': ['8'], Department: ['Unisex Kids'], Model: ['Ty'], Color: ['Gray'], Type: ['Sneakers'], 'Closure Type': ['Hook & Loop'], Style: ['Sneakers'] },
  },
  {
    sku: 'plae-ty-navy-steel-5-5y-tlkf',
    offerId: '125043258011',
    condition: 'USED_GOOD',
    conditionId: 3000,
    conditionDescription: 'Pre-owned in good condition. Normal toddler wear. Includes original PLAE box.',
    aspects: { Brand: ['PLAE'], 'US Shoe Size': ['5.5'], Department: ['Unisex Kids'], Model: ['Ty'], Color: ['Blue'], Type: ['Sneakers'], 'Closure Type': ['Hook & Loop'], Style: ['Sneakers'] },
  },
  {
    sku: 'kamik-sierra-n-navy-2k-u0xt',
    offerId: '125043331011',
    condition: 'USED_ACCEPTABLE',
    conditionId: 3000,
    conditionDescription: 'Pre-owned in fair condition. Signs of regular use but still functional. Waterproof bottom intact. Includes box.',
    aspects: { Brand: ['Kamik'], 'US Shoe Size': ['2'], Department: ['Unisex Kids'], Model: ['Sierra N'], Color: ['Blue'], Type: ['Snow Boots'], Features: ['Waterproof'], Style: ['Snow Boots'] },
  },
  {
    sku: 'nike-kd-tiger-toddler-6c-ufav',
    offerId: '125043377011',
    condition: 'USED_ACCEPTABLE',
    conditionId: 3000,
    conditionDescription: 'Pre-owned in fair condition. Visible wear from toddler use. Tiger patches intact.',
    aspects: { Brand: ['Nike'], 'US Shoe Size': ['6C'], Department: ['Unisex Kids'], Color: ['Orange'], Type: ['Athletic Shoes'], Style: ['Basketball Shoes'] },
  },
  {
    sku: 'nb-498-ml498nvy-navy-11-uv83',
    offerId: '125043465011',
    condition: 'USED_ACCEPTABLE',
    conditionId: 3000,
    conditionDescription: 'Pre-owned in fair condition. Visible wear. No original box included.',
    aspects: { Brand: ['New Balance'], 'US Shoe Size': ['11'], Department: ['Men'], Model: ['498'], Color: ['Blue'], Style: ['ML498NVY'], Type: ['Athletic Shoes'] },
  },
];

const POLICIES = {
  fulfillment: '318955549021',
  payment: '292747358021',
  return: '318955372021',
};

// Pricing from first run
const PRICES: Record<string, number> = {
  'polo-rl-sailboat-shirt-l-nmnd': 32.20,
  'nb-sns-track-jacket-l-nwt-nwdo': 36.00,
  'nb-sns-track-pants-l-o6p0': 72.00,
  'desert-camo-cargo-shorts-m-ooxl': 28.92,
  'assc-reversible-mesh-shorts-l-p0ey': 45.00, // override the $655 outlier
  'carhartt-newel-pant-32-pr5b': 50.25,
  'blueair-311-auto-filter-new-2-q3j4': 25.41,
  'nike-killshot-og-sp-11-ql8d': 64.16,
  'keen-newport-kids-3-nwob-qyi1': 19.43,
  'nike-air-flight-89-11-re1a': 85.40,
  'adidas-stan-smith-green-11-rs5h': 62.16,
  'fly-london-shod-chelsea-eu44-s18g': 63.21,
  'nb-550-bb550pb1-white-11-sgya': 85.25,
  'see-kai-run-atlas-ii-wp-13k-swjo': 30.60,
  'plae-ty-raven-camo-8y-t9co': 30.65,
  'plae-ty-navy-steel-5-5y-tlkf': 38.64,
  'kamik-sierra-n-navy-2k-u0xt': 27.89,
  'nike-kd-tiger-toddler-6c-ufav': 18.35,
  'nb-498-ml498nvy-navy-11-uv83': 51.30,
};

async function main() {
  log('=== Fix & Publish Pipeline ===\n');

  const results: any[] = [];
  const errors: any[] = [];

  for (let i = 0; i < fixes.length; i++) {
    const fix = fixes[i];
    const price = PRICES[fix.sku] || 24.99;
    log(`--- [${i + 1}/${fixes.length}] ${fix.sku} ---`);

    // Step 1: Get current inventory item to preserve images/description
    let currentItem: any;
    try {
      currentItem = await api(`/sell/inventory/v1/inventory_item/${fix.sku}`);
    } catch (e: any) {
      // Item doesn't exist (NB jacket failed at creation)
      if (fix.sku.includes('nb-sns-track-jacket')) {
        log('  Jacket needs fresh creation - skipping (will handle separately)');
        errors.push({ sku: fix.sku, error: 'Needs fresh inventory creation' });
        continue;
      }
      log(`  GET inventory failed: ${e.message}`);
      errors.push({ sku: fix.sku, error: e.message });
      continue;
    }

    // Step 2: Update inventory item with fixed condition + aspects
    log(`  Updating inventory (condition: ${fix.condition} → conditionId will be set at offer level)...`);
    try {
      await api(`/sell/inventory/v1/inventory_item/${fix.sku}`, 'PUT', {
        ...currentItem,
        sku: undefined, // not allowed in body
        locale: undefined,
        condition: fix.condition,
        conditionDescription: fix.conditionDescription,
        product: {
          ...currentItem.product,
          aspects: fix.aspects,
        },
      });
      log('  Inventory updated');
    } catch (e: any) {
      log(`  UPDATE failed: ${e.message}`);
      errors.push({ sku: fix.sku, error: `Update: ${e.message}` });
      continue;
    }

    // Step 3: Delete old offer and create new one with correct category
    if (fix.offerId) {
      try {
        log(`  Withdrawing old offer ${fix.offerId}...`);
        await api(`/sell/inventory/v1/offer/${fix.offerId}/withdraw`, 'POST');
      } catch (e: any) {
        log(`  Withdraw failed (may not be published): ${e.message}`);
      }

      try {
        log(`  Deleting old offer...`);
        await api(`/sell/inventory/v1/offer/${fix.offerId}`, 'DELETE');
      } catch (e: any) {
        log(`  Delete failed: ${e.message}`);
      }
    }

    // Step 4: Create new offer
    log(`  Creating new offer ($${price.toFixed(2)})...`);
    let newOfferId: string;
    try {
      const offerRes = await api('/sell/inventory/v1/offer', 'POST', {
        sku: fix.sku,
        marketplaceId: 'EBAY_US',
        format: 'FIXED_PRICE',
        availableQuantity: 1,
        categoryId: fix.categoryId || getCategoryForSku(fix.sku),
        listingPolicies: {
          fulfillmentPolicyId: POLICIES.fulfillment,
          paymentPolicyId: POLICIES.payment,
          returnPolicyId: POLICIES.return,
        },
        pricingSummary: {
          price: { value: price.toFixed(2), currency: 'USD' },
        },
        merchantLocationKey: 'brooklyn-home',
      });
      newOfferId = offerRes.offerId;
      log(`  New offer: ${newOfferId}`);
    } catch (e: any) {
      log(`  OFFER FAILED: ${e.message}`);
      errors.push({ sku: fix.sku, error: `Offer: ${e.message}` });
      continue;
    }

    // Step 5: Publish
    log(`  Publishing...`);
    try {
      const pubRes = await api(`/sell/inventory/v1/offer/${newOfferId}/publish`, 'POST');
      const url = `https://www.ebay.com/itm/${pubRes.listingId}`;
      log(`  LIVE: ${url}\n`);
      results.push({ sku: fix.sku, listingId: pubRes.listingId, url, price: price.toFixed(2) });
    } catch (e: any) {
      log(`  PUBLISH FAILED: ${e.message}`);
      errors.push({ sku: fix.sku, offerId: newOfferId, error: `Publish: ${e.message}` });
    }
  }

  // Handle NB x SNS jacket separately (needs fresh inventory creation)
  log('\n--- NB x SNS Track Jacket (fresh creation) ---');
  const jacketSku = 'nb-sns-track-jacket-l-nwt-v2';
  const jacketFix = fixes.find(f => f.sku.includes('nb-sns-track-jacket'))!;
  const jacketImages = [
    // Use the R2 URLs from the first upload attempt
  ];

  // Get images from R2 based on the original SKU prefix
  const origSku = 'nb-sns-track-jacket-l-nwt';
  const r2Base = process.env.R2_PUBLIC_URL;
  // We'll need to read the item folder to get image filenames
  const jacketDir = resolve(PROJECT_ROOT, 'items/02a-nb-sns-track-jacket');
  const { readdirSync } = await import('fs');
  const jacketFiles = readdirSync(jacketDir).filter((f: string) => /\.(jpg|jpeg|png)$/i.test(f)).sort();
  const jacketImageUrls = jacketFiles.map((f: string) => `${r2Base}/${origSku}/${f}`);

  try {
    log(`  Creating inventory: ${jacketSku}`);
    await api(`/sell/inventory/v1/inventory_item/${jacketSku}`, 'PUT', {
      availability: { shipToLocationAvailability: { quantity: 1 } },
      condition: 'NEW_WITH_TAGS',
      conditionDescription: 'Brand new with original tags attached. Never worn.',
      product: {
        title: 'New Balance x SNS Track Jacket MJ11600 Snakeskin Blue Black Mens L NWT Collab',
        description: fixes[1].conditionDescription, // placeholder, will use full desc
        aspects: jacketFix.aspects,
        imageUrls: jacketImageUrls,
      },
    });

    log(`  Creating offer...`);
    const offerRes = await api('/sell/inventory/v1/offer', 'POST', {
      sku: jacketSku,
      marketplaceId: 'EBAY_US',
      format: 'FIXED_PRICE',
      availableQuantity: 1,
      categoryId: '57988',
      listingPolicies: {
        fulfillmentPolicyId: POLICIES.fulfillment,
        paymentPolicyId: POLICIES.payment,
        returnPolicyId: POLICIES.return,
      },
      pricingSummary: { price: { value: '36.00', currency: 'USD' } },
      merchantLocationKey: 'brooklyn-home',
    });

    log(`  Publishing...`);
    const pubRes = await api(`/sell/inventory/v1/offer/${offerRes.offerId}/publish`, 'POST');
    const url = `https://www.ebay.com/itm/${pubRes.listingId}`;
    log(`  LIVE: ${url}\n`);
    results.push({ sku: jacketSku, listingId: pubRes.listingId, url, price: '36.00' });
  } catch (e: any) {
    log(`  JACKET FAILED: ${e.message}`);
    errors.push({ sku: jacketSku, error: e.message });
  }

  log(`\n=== SUMMARY ===`);
  log(`Published: ${results.length}`);
  log(`Failed: ${errors.length}`);
  if (results.length > 0) {
    log('\nLive listings:');
    for (const r of results) {
      log(`  $${r.price} - ${r.url}`);
    }
  }
  if (errors.length > 0) {
    log('\nErrors:');
    for (const e of errors) {
      log(`  ${e.sku}: ${e.error.slice(0, 100)}`);
    }
  }

  console.log(JSON.stringify({ results, errors }, null, 2));
}

function getCategoryForSku(sku: string): string {
  if (sku.includes('polo-rl')) return '185101';
  if (sku.includes('nb-sns-track-pants')) return '57989';
  if (sku.includes('nb-sns-track-jacket')) return '57988';
  if (sku.includes('camo-shorts') || sku.includes('assc')) return '15689';
  if (sku.includes('carhartt')) return '11483';
  if (sku.includes('blueair')) return '171827';
  if (sku.includes('killshot') || sku.includes('flight-89') || sku.includes('stan-smith') || sku.includes('nb-550') || sku.includes('nb-498')) return '15709';
  if (sku.includes('keen') || sku.includes('see-kai') || sku.includes('plae') || sku.includes('kamik') || sku.includes('kd-tiger')) return '57974';
  if (sku.includes('fly-london')) return '11498';
  return '11450';
}

main().catch((err) => {
  console.error(`\nFatal: ${err.message}`);
  process.exit(1);
});
