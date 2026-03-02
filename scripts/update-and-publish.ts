#!/usr/bin/env bun
/**
 * Script to update offer with location and publish
 */

import { EbayClient } from '../src/lib/ebay-client';
import type { Offer } from '../src/types/ebay';

const config = {
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: (process.env.EBAY_ENV as 'sandbox' | 'production') || 'sandbox',
};

async function updateAndPublish() {
  console.log('📋 Updating and publishing offer');
  console.log('');

  const client = new EbayClient(config);
  const sku = 'SKU-20251111-001';
  const offerId = '10562573010';

  const offer: any = {
    sku,
    marketplaceId: 'EBAY_US',
    format: 'FIXED_PRICE',
    availableQuantity: 1,
    categoryId: '71240',
    listingDescription: `<h2>Blueair Blue Pure 411 Genuine Replacement Filter - New & Sealed</h2>
<p>Genuine Blueair replacement filter for Blue Pure 411, 411+, and 411 Auto air purifiers.</p>`,
    listingPolicies: {
      paymentPolicyId: '292747358021',
      returnPolicyId: '318955372021',
      fulfillmentPolicyId: '318955549021',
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
    console.log('Updating offer with location...');
    await client.updateOffer(offerId, offer as Offer);
    console.log('✅ Offer updated');
    console.log('');

    console.log('Publishing...');
    const published = await client.publishOffer(offerId);
    console.log('');
    console.log('🎉 Listing published successfully!');
    console.log('Listing ID:', published.listingId);
    console.log('');
    console.log('View it at:');
    console.log(`https://www.sandbox.ebay.com/itm/${published.listingId}`);
    console.log('');

    return published.listingId;
  } catch (error: any) {
    console.error('');
    console.error('❌ Error:', error.message);
    throw error;
  }
}

updateAndPublish()
  .then((listingId) => {
    console.log('🎊 Success! Your first test listing is live!');
    console.log('Listing ID:', listingId);
  })
  .catch(() => {
    process.exit(1);
  });
