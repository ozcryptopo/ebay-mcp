#!/usr/bin/env bun
/**
 * Script to create an offer with manually provided policy IDs
 * Usage: bun run scripts/create-offer-with-policies.ts [payment-id] [return-id] [fulfillment-id]
 */

import { EbayClient } from '../src/lib/ebay-client';
import type { Offer } from '../src/types/ebay';

const config = {
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: (process.env.EBAY_ENV as 'sandbox' | 'production') || 'sandbox',
};

async function createOffer(paymentPolicyId: string, returnPolicyId: string, fulfillmentPolicyId: string) {
  console.log('📋 Creating offer for BlueAir filter listing');
  console.log('Environment:', config.environment);
  console.log('');
  console.log('Using policies:');
  console.log('  Payment:', paymentPolicyId);
  console.log('  Return:', returnPolicyId);
  console.log('  Fulfillment:', fulfillmentPolicyId);
  console.log('');

  const client = new EbayClient(config);
  const sku = 'SKU-20251111-001';

  const offer: Offer = {
    sku,
    marketplaceId: 'EBAY_US',
    format: 'FIXED_PRICE',
    availableQuantity: 1,
    categoryId: '71240', // Air Purifiers
    listingDescription: `<h2>Blueair Blue Pure 411 Genuine Replacement Filter - New & Sealed</h2>
<p>Genuine Blueair replacement filter for Blue Pure 411, 411+, and 411 Auto air purifiers. Never used, still sealed in original plastic packaging with original box included.</p>

<h3>Product Details:</h3>
<ul>
<li>Brand: Blueair</li>
<li>Type: Particle + Carbon Filter</li>
<li>Model: Compatible with Blue Pure 411 / 411+ / 411 Auto</li>
<li>UPC/EAN: 689122009858</li>
<li>Designed in Sweden, Made in China</li>
</ul>

<h3>Condition:</h3>
<ul>
<li>Filter is brand new, never installed</li>
<li>Still sealed in original protective plastic wrap</li>
<li>Original box included (box opened but in good condition)</li>
<li>From smoke-free, pet-free home</li>
</ul>

<h3>What's Included:</h3>
<ul>
<li>1x Genuine Blueair replacement filter (sealed)</li>
<li>Original retail packaging</li>
</ul>

<p><strong>Free USPS Ground Advantage shipping • Ships within 1 business day • 30-day returns accepted</strong></p>`,
    listingPolicies: {
      paymentPolicyId,
      returnPolicyId,
      fulfillmentPolicyId,
    },
    pricingSummary: {
      price: {
        value: '18.95',
        currency: 'USD',
      },
    },
  };

  try {
    console.log('Creating offer...');
    const result = await client.createOffer(offer);
    console.log('');
    console.log('✅ Offer created successfully!');
    console.log('Offer ID:', result.offerId);
    console.log('');
    console.log('📝 Next step: Publish the listing');
    console.log(`   bun run scripts/publish-offer.ts ${result.offerId}`);
    console.log('');
    return result.offerId;
  } catch (error: any) {
    console.error('');
    console.error('❌ Error creating offer:', error.message);
    throw error;
  }
}

// Get policy IDs from command line arguments
const args = process.argv.slice(2);

if (args.length < 3) {
  console.log('Usage: bun run scripts/create-offer-with-policies.ts [payment-id] [return-id] [fulfillment-id]');
  console.log('');
  console.log('To get your policy IDs:');
  console.log('1. Go to: https://sandbox.ebay.com/');
  console.log('2. Navigate to: Seller Hub → Account → Business Policies');
  console.log('3. Click on each policy to see its ID in the URL or details');
  console.log('');
  console.log('Example:');
  console.log('  bun run scripts/create-offer-with-policies.ts 123456 789012 345678');
  process.exit(1);
}

const [paymentPolicyId, returnPolicyId, fulfillmentPolicyId] = args;

createOffer(paymentPolicyId, returnPolicyId, fulfillmentPolicyId)
  .then((offerId) => {
    console.log('🎉 Ready to publish! Offer ID:', offerId);
  })
  .catch(() => {
    process.exit(1);
  });
