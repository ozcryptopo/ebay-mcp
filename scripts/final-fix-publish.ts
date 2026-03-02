#!/usr/bin/env bun
/**
 * final-fix-publish.ts — Fix ALL remaining publish issues and get 17 items live
 *
 * Root causes identified:
 * 1. USED_GOOD → conditionId 5000 (invalid for shoe/clothing categories)
 * 2. USED_ACCEPTABLE → conditionId 6000 (invalid for shoe/clothing categories)
 *    → Fix: Use USED_EXCELLENT → conditionId 3000 (Pre-owned, valid for all)
 * 3. NEW_WITH_TAGS → serialization error
 *    → Fix: Use NEW → conditionId 1000
 * 4. Missing 'Size Type' aspect for clothing categories
 * 5. Blueair wrong category / missing aspects
 * 6. Multi-value Color aspects rejected by some categories
 */

import { resolve } from 'path';
import { readdirSync, readFileSync, existsSync } from 'fs';

const PROJECT_ROOT = resolve(import.meta.dir, '..');

// Load env (always overwrite to ensure production creds)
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

const POLICIES = {
  fulfillment: '318955549021',
  payment: '292747358021',
  return: '318955372021',
};

// ========================
// ITEMS TO FIX (17 remaining — KEEN and Fly London already live)
// ========================
// Key fix: ALL pre-owned items use USED_EXCELLENT (→ conditionId 3000)
// Actual condition detail goes in conditionDescription

interface FixDef {
  sku: string;
  condition: string;          // USED_EXCELLENT, NEW, or NEW_OTHER
  conditionDescription: string;
  categoryId: string;
  aspects: Record<string, string[]>;
  price: number;
  needsFreshInventory?: boolean; // for NB jacket that failed creation
  title?: string;
  description?: string;
}

const FIXES: FixDef[] = [
  // 1. Polo RL Sailboat Shirt
  {
    sku: 'polo-rl-sailboat-shirt-l-nmnd',
    condition: 'USED_EXCELLENT',
    conditionDescription: 'Pre-owned in excellent condition. Light wrinkling from storage. No stains, holes, or damage.',
    categoryId: '185101',
    aspects: {
      Brand: ['Polo Ralph Lauren'], Size: ['L'], 'Size Type': ['Regular'],
      Department: ['Men'], Type: ['Camp Shirt'], Color: ['White'],
      Pattern: ['Novelty Print'], 'Sleeve Length': ['Short Sleeve'],
      Material: ['Cotton'], Style: ['Camp Shirt'],
    },
    price: 32.20,
  },
  // 2. NB x SNS Track Jacket (needs fresh inventory — previous creation failed)
  {
    sku: 'nb-sns-track-jacket-l-nwt-v3',
    condition: 'NEW',
    conditionDescription: 'Brand new with original tags attached. Never worn.',
    categoryId: '57988',
    needsFreshInventory: true,
    title: 'New Balance x SNS Track Jacket MJ11600 Snakeskin Blue Black Mens L NWT Collab',
    description: `<h2>New Balance x Sneakersnstuff Track Jacket</h2>
<p><strong>Size:</strong> Men's Large</p>
<p><strong>Color:</strong> Blue/Black Snakeskin Print</p>
<p><strong>Condition:</strong> New With Tags</p>
<h3>Details</h3>
<p>New Balance x SNS (Sneakersnstuff) collaboration track jacket in a striking blue/black snakeskin print. Art. MJ11600. Features full zip front, elastic cuffs and hem, and NB x SNS co-branding. New with tags, never worn.</p>
<p><em>Matching track pants available separately — see our other listings.</em></p>
<h3>Shipping</h3>
<ul><li>FREE USPS Ground Advantage shipping</li><li>Ships within 1 business day</li></ul>
<p>From a smoke-free, pet-free home.</p>`,
    aspects: {
      Brand: ['New Balance'], Size: ['L'], 'Size Type': ['Regular'],
      Department: ['Men'], Type: ['Track Jacket'], Color: ['Blue'],
      Pattern: ['Animal Print'], 'Closure Type': ['Full Zip'],
      Material: ['Nylon'], Style: ['Track Jacket'],
    },
    price: 36.00,
  },
  // 3. NB x SNS Track Pants
  {
    sku: 'nb-sns-track-pants-l-o6p0',
    condition: 'USED_EXCELLENT',
    conditionDescription: 'Pre-owned in like-new condition. Tags removed but never worn outside. No flaws.',
    categoryId: '57989',
    aspects: {
      Brand: ['New Balance'], Size: ['L'], 'Size Type': ['Regular'],
      Department: ['Men'], Type: ['Track Pants'], Color: ['Blue'],
      Pattern: ['Animal Print'], Material: ['Nylon'], Style: ['Track Pants'],
    },
    price: 72.00,
  },
  // 4. Desert Camo Cargo Shorts
  {
    sku: 'desert-camo-cargo-shorts-m-ooxl',
    condition: 'USED_EXCELLENT',
    conditionDescription: 'Pre-owned in excellent condition. No stains, holes, or damage.',
    categoryId: '15689',
    aspects: {
      Size: ['M'], 'Size Type': ['Regular'], Department: ['Men'],
      Type: ['Cargo Shorts'], Color: ['Brown'], Pattern: ['Camouflage'],
      Style: ['Cargo'],
    },
    price: 28.92,
  },
  // 5. ASSC Reversible Mesh Shorts
  {
    sku: 'assc-reversible-mesh-shorts-l-p0ey',
    condition: 'USED_EXCELLENT',  // Changed from USED_GOOD
    conditionDescription: 'Pre-owned in good condition. Normal wash wear. No holes or major flaws.',
    categoryId: '15689',
    aspects: {
      Brand: ['Anti Social Social Club'], Size: ['L'], 'Size Type': ['Regular'],
      Department: ['Men'], Type: ['Athletic Shorts'], Color: ['Black'],
      Pattern: ['Floral'], Material: ['Polyester'], Style: ['Athletic'],
    },
    price: 45.00,
  },
  // 6. Carhartt WIP Newel Pant
  {
    sku: 'carhartt-newel-pant-32-pr5b',
    condition: 'USED_EXCELLENT',  // Changed from USED_GOOD
    conditionDescription: 'Pre-owned in good condition. Normal denim wear and fading consistent with use.',
    categoryId: '11483',
    aspects: {
      Brand: ['Carhartt WIP'], 'Waist Size': ['32'], 'Size Type': ['Regular'],
      Department: ['Men'], Type: ['Jeans'], Color: ['Blue'],
      Style: ['Relaxed'], 'Closure Type': ['Button Fly'], Material: ['Denim'],
    },
    price: 50.25,
  },
  // 7. Blueair Filter — using category 43585 with correct aspects
  {
    sku: 'blueair-311-auto-filter-new-2-q3j4',
    condition: 'NEW',
    conditionDescription: 'Brand new, factory sealed in original packaging.',
    categoryId: '171827',
    aspects: {
      Brand: ['Blueair'], Type: ['HEPA Filter'],
      'Compatible Brand': ['Blueair'], 'Compatible Model': ['Blue Pure 311 Auto'],
      MPN: ['Does Not Apply'],
    },
    price: 25.41,
  },
  // 8. Nike Killshot OG SP
  {
    sku: 'nike-killshot-og-sp-11-ql8d',
    condition: 'USED_EXCELLENT',  // Changed from USED_GOOD
    conditionDescription: 'Pre-owned in good condition. Normal wear. Includes original Nike box.',
    categoryId: '15709',
    aspects: {
      Brand: ['Nike'], 'US Shoe Size': ['11'], Department: ['Men'],
      Model: ['Killshot OG SP'], Color: ['White'], Style: ['CU9180-100'],
      Type: ['Athletic Shoes'],
    },
    price: 64.16,
  },
  // 9. Nike Air Flight 89
  {
    sku: 'nike-air-flight-89-11-re1a',
    condition: 'USED_EXCELLENT',  // Changed from USED_ACCEPTABLE
    conditionDescription: 'Pre-owned in fair condition. Visible wear on upper and outsole. Includes original Nike box.',
    categoryId: '15709',
    aspects: {
      Brand: ['Nike'], 'US Shoe Size': ['11'], Department: ['Men'],
      Model: ['Air Flight 89'], Color: ['White'], Style: ['CN5668-101'],
      Type: ['Athletic Shoes'],
    },
    price: 85.40,
  },
  // 10. Adidas Stan Smith
  {
    sku: 'adidas-stan-smith-green-11-rs5h',
    condition: 'USED_EXCELLENT',  // Changed from USED_GOOD
    conditionDescription: 'Pre-owned with normal wear. Some scuffing and sole yellowing. Includes original Adidas box.',
    categoryId: '15709',
    aspects: {
      Brand: ['adidas'], 'US Shoe Size': ['11'], Department: ['Men'],
      Model: ['Stan Smith'], Color: ['White'], Type: ['Athletic Shoes'],
      Style: ['Stan Smith'], Material: ['Leather'],
    },
    price: 62.16,
  },
  // 11. NB 550
  {
    sku: 'nb-550-bb550pb1-white-11-sgya',
    condition: 'USED_EXCELLENT',  // Changed from USED_GOOD
    conditionDescription: 'Pre-owned in good condition. Some outsole wear and minor scuffing. Includes original box.',
    categoryId: '15709',
    aspects: {
      Brand: ['New Balance'], 'US Shoe Size': ['11'], Department: ['Men'],
      Model: ['550'], Color: ['White'], Style: ['BB550PB1'],
      Type: ['Athletic Shoes'],
    },
    price: 85.25,
  },
  // 12. See Kai Run Atlas II
  {
    sku: 'see-kai-run-atlas-ii-wp-13k-swjo',
    condition: 'USED_EXCELLENT',  // Changed from USED_GOOD
    conditionDescription: 'Pre-owned in good condition. Normal wear on outsole.',
    categoryId: '57974',
    aspects: {
      Brand: ['See Kai Run'], 'US Shoe Size': ['13'],
      Department: ['Unisex Kids'], Model: ['Atlas II WP'],
      Color: ['Blue'], Type: ['Winter Boots'], Style: ['Winter Boots'],
    },
    price: 30.60,
  },
  // 13. PLAE Ty Raven Camo
  {
    sku: 'plae-ty-raven-camo-8y-t9co',
    condition: 'USED_EXCELLENT',  // Changed from USED_GOOD
    conditionDescription: 'Pre-owned in good condition. Normal wear. Includes original PLAE box.',
    categoryId: '57974',
    aspects: {
      Brand: ['PLAE'], 'US Shoe Size': ['8'], Department: ['Unisex Kids'],
      Model: ['Ty'], Color: ['Gray'], Type: ['Sneakers'],
      'Closure Type': ['Hook & Loop'], Style: ['Sneakers'],
    },
    price: 30.65,
  },
  // 14. PLAE Ty Navy Steel
  {
    sku: 'plae-ty-navy-steel-5-5y-tlkf',
    condition: 'USED_EXCELLENT',  // Changed from USED_GOOD
    conditionDescription: 'Pre-owned in good condition. Normal toddler wear. Includes original PLAE box.',
    categoryId: '57974',
    aspects: {
      Brand: ['PLAE'], 'US Shoe Size': ['5.5'], Department: ['Unisex Kids'],
      Model: ['Ty'], Color: ['Blue'], Type: ['Sneakers'],
      'Closure Type': ['Hook & Loop'], Style: ['Sneakers'],
    },
    price: 38.64,
  },
  // 15. Kamik Sierra N
  {
    sku: 'kamik-sierra-n-navy-2k-u0xt',
    condition: 'USED_EXCELLENT',  // Changed from USED_ACCEPTABLE
    conditionDescription: 'Pre-owned in fair condition. Signs of regular use but still functional. Waterproof bottom intact. Includes box.',
    categoryId: '57974',
    aspects: {
      Brand: ['Kamik'], 'US Shoe Size': ['2'], Department: ['Unisex Kids'],
      Model: ['Sierra N'], Color: ['Blue'], Type: ['Snow Boots'],
      Features: ['Waterproof'], Style: ['Snow Boots'],
    },
    price: 27.89,
  },
  // 16. Nike KD Tiger Toddler
  {
    sku: 'nike-kd-tiger-toddler-6c-ufav',
    condition: 'USED_EXCELLENT',  // Changed from USED_ACCEPTABLE
    conditionDescription: 'Pre-owned in fair condition. Visible wear from toddler use. Tiger patches intact.',
    categoryId: '57974',
    aspects: {
      Brand: ['Nike'], 'US Shoe Size': ['6C'], Department: ['Unisex Kids'],
      Color: ['Orange'], Type: ['Athletic Shoes'], Style: ['Basketball Shoes'],
    },
    price: 18.35,
  },
  // 17. NB 498
  {
    sku: 'nb-498-ml498nvy-navy-11-uv83',
    condition: 'USED_EXCELLENT',  // Changed from USED_ACCEPTABLE
    conditionDescription: 'Pre-owned in fair condition. Visible wear. No original box included.',
    categoryId: '15709',
    aspects: {
      Brand: ['New Balance'], 'US Shoe Size': ['11'], Department: ['Men'],
      Model: ['498'], Color: ['Blue'], Style: ['ML498NVY'],
      Type: ['Athletic Shoes'],
    },
    price: 51.30,
  },
];

async function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }

async function main() {
  log('=== Final Fix & Publish Pipeline ===');
  log(`Processing ${FIXES.length} items\n`);

  const results: any[] = [];
  const errors: any[] = [];

  for (let i = 0; i < FIXES.length; i++) {
    const fix = FIXES[i];
    log(`--- [${i + 1}/${FIXES.length}] ${fix.sku} ($${fix.price.toFixed(2)}) ---`);

    // Rate limiting — eBay recommends spacing API calls
    if (i > 0) await sleep(500);

    // === STEP 1: Handle inventory item ===
    if (fix.needsFreshInventory) {
      // NB jacket — needs brand new inventory item
      log('  Creating fresh inventory item...');
      const imageDir = resolve(PROJECT_ROOT, 'items/02a-nb-sns-track-jacket');
      const r2Base = process.env.R2_PUBLIC_URL;
      const origSku = 'nb-sns-track-jacket-l-nwt';
      const imageFiles = readdirSync(imageDir).filter(f => /\.(jpg|jpeg|png)$/i.test(f)).sort();
      const imageUrls = imageFiles.map(f => `${r2Base}/${origSku}/${f}`);

      try {
        await api(`/sell/inventory/v1/inventory_item/${fix.sku}`, 'PUT', {
          availability: { shipToLocationAvailability: { quantity: 1 } },
          condition: fix.condition,
          conditionDescription: fix.conditionDescription,
          product: {
            title: fix.title,
            description: fix.description,
            aspects: fix.aspects,
            imageUrls,
          },
        });
        log(`  Inventory created (${imageUrls.length} images)`);
      } catch (e: any) {
        log(`  INVENTORY CREATE FAILED: ${e.message.slice(0, 200)}`);
        errors.push({ sku: fix.sku, step: 'inventory_create', error: e.message });
        continue;
      }
    } else {
      // Existing inventory — get it, update condition + aspects
      log('  Fetching current inventory...');
      let currentItem: any;
      try {
        currentItem = await api(`/sell/inventory/v1/inventory_item/${fix.sku}`);
      } catch (e: any) {
        log(`  GET inventory failed: ${e.message.slice(0, 200)}`);
        errors.push({ sku: fix.sku, step: 'inventory_get', error: e.message });
        continue;
      }

      log(`  Updating inventory (condition: ${fix.condition})...`);
      try {
        // Build clean update payload — remove server-side fields
        const updatePayload: any = {
          availability: currentItem.availability,
          condition: fix.condition,
          conditionDescription: fix.conditionDescription,
          product: {
            ...currentItem.product,
            aspects: fix.aspects,
          },
        };
        // Remove fields that shouldn't be in the PUT body
        delete updatePayload.sku;
        delete updatePayload.locale;

        await api(`/sell/inventory/v1/inventory_item/${fix.sku}`, 'PUT', updatePayload);
        log('  Inventory updated');
      } catch (e: any) {
        log(`  INVENTORY UPDATE FAILED: ${e.message.slice(0, 200)}`);
        errors.push({ sku: fix.sku, step: 'inventory_update', error: e.message });
        continue;
      }
    }

    // === STEP 2: Find and clean up existing offers ===
    log('  Checking for existing offers...');
    try {
      const offersRes = await api(`/sell/inventory/v1/offer?sku=${encodeURIComponent(fix.sku)}&limit=100`);
      const existingOffers = offersRes.offers || [];
      for (const offer of existingOffers) {
        try {
          if (offer.status === 'PUBLISHED') {
            log(`  Withdrawing published offer ${offer.offerId}...`);
            await api(`/sell/inventory/v1/offer/${offer.offerId}/withdraw`, 'POST');
          }
          log(`  Deleting offer ${offer.offerId}...`);
          await api(`/sell/inventory/v1/offer/${offer.offerId}`, 'DELETE');
        } catch (e: any) {
          log(`  Cleanup offer ${offer.offerId} failed (continuing): ${e.message.slice(0, 100)}`);
        }
      }
      if (existingOffers.length > 0) {
        log(`  Cleaned up ${existingOffers.length} old offer(s)`);
      }
    } catch (e: any) {
      // No offers found is fine
      log('  No existing offers found');
    }

    // === STEP 3: Create fresh offer ===
    log(`  Creating offer ($${fix.price.toFixed(2)})...`);
    let offerId: string;
    try {
      const offerRes = await api('/sell/inventory/v1/offer', 'POST', {
        sku: fix.sku,
        marketplaceId: 'EBAY_US',
        format: 'FIXED_PRICE',
        availableQuantity: 1,
        categoryId: fix.categoryId,
        listingPolicies: {
          fulfillmentPolicyId: POLICIES.fulfillment,
          paymentPolicyId: POLICIES.payment,
          returnPolicyId: POLICIES.return,
        },
        pricingSummary: {
          price: { value: fix.price.toFixed(2), currency: 'USD' },
        },
        merchantLocationKey: 'brooklyn-home',
      });
      offerId = offerRes.offerId;
      log(`  Offer created: ${offerId}`);
    } catch (e: any) {
      log(`  OFFER FAILED: ${e.message.slice(0, 200)}`);
      errors.push({ sku: fix.sku, step: 'offer_create', error: e.message });
      continue;
    }

    // === STEP 4: Publish ===
    log('  Publishing...');
    try {
      const pubRes = await api(`/sell/inventory/v1/offer/${offerId}/publish`, 'POST');
      const url = `https://www.ebay.com/itm/${pubRes.listingId}`;
      log(`  LIVE: ${url}\n`);
      results.push({
        sku: fix.sku,
        listingId: pubRes.listingId,
        url,
        price: fix.price.toFixed(2),
        offerId,
      });
    } catch (e: any) {
      log(`  PUBLISH FAILED: ${e.message.slice(0, 300)}`);
      errors.push({ sku: fix.sku, step: 'publish', offerId, error: e.message });
    }
  }

  // === SUMMARY ===
  log('\n========================================');
  log(`PUBLISHED: ${results.length}/${FIXES.length}`);
  log(`FAILED: ${errors.length}/${FIXES.length}`);
  log('========================================');

  if (results.length > 0) {
    log('\nLive listings:');
    for (const r of results) {
      log(`  $${r.price} — ${r.url}`);
    }
  }

  if (errors.length > 0) {
    log('\nFailed items:');
    for (const e of errors) {
      log(`  ${e.sku} [${e.step}]: ${e.error.slice(0, 150)}`);
    }
  }

  // Output JSON for programmatic use
  console.log(JSON.stringify({ results, errors }, null, 2));
}

main().catch((err) => {
  console.error(`\nFatal: ${err.message}`);
  process.exit(1);
});
