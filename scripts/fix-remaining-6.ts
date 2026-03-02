#!/usr/bin/env bun
/**
 * Fix the last 6 items:
 * 1. NB SNS pants — add Inseam aspect
 * 2. Desert camo shorts — add Brand aspect
 * 3. Carhartt Newel — add Inseam aspect
 * 4. Blueair filter — change category to 43509
 * 5. Kamik — retry (was eBay 500 server error)
 * 6. Nike KD Tiger — retry (was eBay 500 server error)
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

const POLICIES = {
  fulfillment: '318955549021',
  payment: '292747358021',
  return: '318955372021',
};

interface Fix {
  sku: string;
  existingOfferId: string;  // from failed publish attempt
  categoryId: string;
  price: number;
  aspectsToAdd: Record<string, string[]>;  // merge into existing aspects
  isKdTiger?: boolean;  // needs full inventory recreate
}

const FIXES: Fix[] = [
  {
    sku: 'nb-sns-track-pants-l-o6p0',
    existingOfferId: '125045894011',
    categoryId: '57989',
    price: 72.00,
    aspectsToAdd: { Inseam: ['31'] },
  },
  {
    sku: 'desert-camo-cargo-shorts-m-ooxl',
    existingOfferId: '125046359011',
    categoryId: '15689',
    price: 28.92,
    aspectsToAdd: { Brand: ['Unbranded'] },
  },
  {
    sku: 'carhartt-newel-pant-32-pr5b',
    existingOfferId: '125046375011',
    categoryId: '11483',
    price: 50.25,
    aspectsToAdd: { Inseam: ['32'], Size: ['32'] },
  },
  {
    sku: 'blueair-311-auto-filter-new-2-q3j4',
    existingOfferId: '125045940011',
    categoryId: '43509',  // Correct category: Air Filters
    price: 25.41,
    aspectsToAdd: {},  // no extra aspects needed
  },
  {
    sku: 'kamik-sierra-n-navy-2k-u0xt',
    existingOfferId: '125046403011',
    categoryId: '57974',
    price: 27.89,
    aspectsToAdd: {},
  },
  {
    sku: 'nike-kd-tiger-toddler-6c-ufav',
    existingOfferId: '125046423011',
    categoryId: '57974',
    price: 18.35,
    aspectsToAdd: {},
    isKdTiger: true,
  },
];

async function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }

async function main() {
  log('=== Fix Remaining 6 Items ===\n');

  const results: any[] = [];
  const errors: any[] = [];

  for (let i = 0; i < FIXES.length; i++) {
    const fix = FIXES[i];
    log(`--- [${i + 1}/${FIXES.length}] ${fix.sku} ---`);
    if (i > 0) await sleep(1000);

    // Step 1: Get or recreate inventory
    let currentItem: any;
    try {
      currentItem = await api(`/sell/inventory/v1/inventory_item/${fix.sku}`);
      log('  Got inventory item');
    } catch (e: any) {
      if (fix.isKdTiger) {
        // KD Tiger needs full recreate — get images from R2
        log('  Inventory not found, recreating KD Tiger...');
        const imageDir = resolve(PROJECT_ROOT, 'items/17-nike-kd-tiger-toddler');
        const r2Base = process.env.R2_PUBLIC_URL;
        const imageFiles = readdirSync(imageDir).filter(f => /\.(jpg|jpeg|png)$/i.test(f)).sort();
        const imageUrls = imageFiles.map(f => `${r2Base}/nike-kd-tiger-toddler-6c/${f}`);

        try {
          await api(`/sell/inventory/v1/inventory_item/${fix.sku}`, 'PUT', {
            availability: { shipToLocationAvailability: { quantity: 1 } },
            condition: 'USED_EXCELLENT',
            conditionDescription: 'Pre-owned in fair condition. Visible wear from toddler use. Tiger patches intact.',
            product: {
              title: 'Nike KD Kevin Durant Toddler Shoes Size 6C Orange Tiger Tongue Patch Basketball',
              description: `<h2>Nike KD Toddler Basketball Shoes — Tiger Edition</h2>
<p><strong>Size:</strong> Toddler 6C</p>
<p><strong>Color:</strong> Orange/Black</p>
<p><strong>Condition:</strong> Pre-owned, fair</p>
<h3>Details</h3>
<p>Nike KD (Kevin Durant) toddler basketball shoes in orange/black colorway with adorable embroidered tiger face tongue patches. Mesh upper with synthetic overlays. Fun animal-themed design perfect for little ones.</p>
<h3>Condition Notes</h3>
<ul><li>Fair pre-owned condition</li><li>Visible wear consistent with toddler use</li><li>Tiger tongue patches intact</li></ul>
<h3>Shipping</h3>
<ul><li>FREE USPS Ground Advantage shipping</li><li>Ships within 1 business day</li></ul>
<p>From a smoke-free, pet-free home.</p>`,
              aspects: {
                Brand: ['Nike'], 'US Shoe Size': ['6C'], Department: ['Unisex Kids'],
                Color: ['Orange'], Type: ['Athletic Shoes'], Style: ['Basketball Shoes'],
              },
              imageUrls,
            },
          });
          log(`  Inventory recreated (${imageUrls.length} images)`);
          // Now skip the update step below
          currentItem = null;
        } catch (e2: any) {
          log(`  RECREATE FAILED: ${e2.message.slice(0, 200)}`);
          errors.push({ sku: fix.sku, error: e2.message });
          continue;
        }
      } else {
        log(`  GET FAILED: ${e.message.slice(0, 200)}`);
        errors.push({ sku: fix.sku, error: e.message });
        continue;
      }
    }

    // Step 2: Update inventory with missing aspects (if we have current item)
    if (currentItem && Object.keys(fix.aspectsToAdd).length > 0) {
      log(`  Adding aspects: ${Object.keys(fix.aspectsToAdd).join(', ')}...`);
      const updatedAspects = {
        ...currentItem.product?.aspects,
        ...fix.aspectsToAdd,
      };
      try {
        await api(`/sell/inventory/v1/inventory_item/${fix.sku}`, 'PUT', {
          availability: currentItem.availability,
          condition: currentItem.condition,
          conditionDescription: currentItem.conditionDescription,
          product: {
            ...currentItem.product,
            aspects: updatedAspects,
          },
        });
        log('  Inventory updated');
      } catch (e: any) {
        log(`  UPDATE FAILED: ${e.message.slice(0, 200)}`);
        errors.push({ sku: fix.sku, error: e.message });
        continue;
      }
    }

    // Step 3: Clean up existing offer and create new one
    // (Need new offer for Blueair due to category change; for others,
    //  deleting and recreating is cleanest since offers might be stale)
    if (fix.existingOfferId) {
      try {
        log(`  Deleting old offer ${fix.existingOfferId}...`);
        await api(`/sell/inventory/v1/offer/${fix.existingOfferId}`, 'DELETE');
      } catch (e: any) {
        log(`  Delete failed (continuing): ${e.message.slice(0, 100)}`);
      }
    }

    // Also check for any other lingering offers
    try {
      const offersRes = await api(`/sell/inventory/v1/offer?sku=${encodeURIComponent(fix.sku)}&limit=100`);
      for (const offer of (offersRes.offers || [])) {
        try {
          if (offer.status === 'PUBLISHED') {
            await api(`/sell/inventory/v1/offer/${offer.offerId}/withdraw`, 'POST');
          }
          await api(`/sell/inventory/v1/offer/${offer.offerId}`, 'DELETE');
          log(`  Cleaned up lingering offer ${offer.offerId}`);
        } catch {}
      }
    } catch {}

    // Step 4: Create fresh offer
    log(`  Creating offer ($${fix.price.toFixed(2)}, cat: ${fix.categoryId})...`);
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
      log(`  Offer: ${offerId}`);
    } catch (e: any) {
      log(`  OFFER FAILED: ${e.message.slice(0, 200)}`);
      errors.push({ sku: fix.sku, error: e.message });
      continue;
    }

    // Step 5: Publish
    log('  Publishing...');
    try {
      const pubRes = await api(`/sell/inventory/v1/offer/${offerId}/publish`, 'POST');
      const url = `https://www.ebay.com/itm/${pubRes.listingId}`;
      log(`  LIVE: ${url}\n`);
      results.push({ sku: fix.sku, listingId: pubRes.listingId, url, price: fix.price.toFixed(2) });
    } catch (e: any) {
      log(`  PUBLISH FAILED: ${e.message.slice(0, 300)}`);
      errors.push({ sku: fix.sku, offerId, error: e.message });
    }
  }

  log('\n========================================');
  log(`PUBLISHED: ${results.length}/${FIXES.length}`);
  log(`FAILED: ${errors.length}/${FIXES.length}`);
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
