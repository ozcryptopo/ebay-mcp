#!/usr/bin/env bun
/**
 * Final attempt to publish with new Priority Mail fulfillment policy
 */

import { EbayClient } from '../src/lib/ebay-client';
import type { Offer } from '../src/types/ebay';

const config = {
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: (process.env.EBAY_ENV as 'sandbox' | 'production') || 'sandbox',
};

async function finalPublish() {
  console.log('🚀 Creating offer with Priority Mail policy');
  console.log('');

  const client = new EbayClient(config);
  const sku = 'SKU-20251111-001';

  // Delete any existing offers first
  const oldOfferIds = ['10562573010', '10562614010'];
  for (const offerId of oldOfferIds) {
    try {
      await (client as any).request(`/sell/inventory/v1/offer/${offerId}`, {
        method: 'DELETE',
      });
      console.log(`Deleted old offer: ${offerId}`);
    } catch (error) {
      // Ignore if already deleted
    }
  }

  console.log('');
  console.log('Creating new offer with Priority Mail policy...');

  const offer: Offer = {
    sku,
    marketplaceId: 'EBAY_US',
    format: 'FIXED_PRICE',
    availableQuantity: 1,
    categoryId: '71240',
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

<p><strong>Free USPS Priority Mail shipping • Ships within 1 business day • 30-day returns accepted</strong></p>`,
    listingPolicies: {
      paymentPolicyId: '292747358021',
      returnPolicyId: '318955372021',
      fulfillmentPolicyId: '292747455021', // NEW Priority Mail policy
    },
    pricingSummary: {
      price: {
        value: '18.95',
        currency: 'USD',
      },
    },
    merchantLocationKey: 'warehouse-sf',
  };

  try {
    const result = await client.createOffer(offer);
    console.log('✅ New offer created!');
    console.log('Offer ID:', result.offerId);
    console.log('');

    console.log('Publishing to eBay sandbox...');
    const published = await client.publishOffer(result.offerId);
    console.log('');
    console.log('🎉🎉🎉 LISTING PUBLISHED SUCCESSFULLY! 🎉🎉🎉');
    console.log('');
    console.log('Listing ID:', published.listingId);
    console.log('');
    console.log('View your listing at:');
    console.log(`https://www.sandbox.ebay.com/itm/${published.listingId}`);
    console.log('');

    return published.listingId;
  } catch (error: any) {
    console.error('');
    console.error('❌ Error:', error.message);
    throw error;
  }
}

finalPublish()
  .then((listingId) => {
    console.log('🎊 SUCCESS! Your first test listing is live!');
    console.log('Listing ID:', listingId);
    console.log('');
    console.log('Next steps:');
    console.log('- View the listing in eBay sandbox');
    console.log('- Try the workflow with your next item');
    console.log('- When ready, switch to production environment');
  })
  .catch(() => {
    process.exit(1);
  });
