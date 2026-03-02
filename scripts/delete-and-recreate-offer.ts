#!/usr/bin/env bun
/**
 * Delete old offer and create a fresh one with all correct settings
 */

import { EbayClient } from '../src/lib/ebay-client';
import type { Offer } from '../src/types/ebay';

const config = {
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: (process.env.EBAY_ENV as 'sandbox' | 'production') || 'sandbox',
};

async function deleteAndRecreate() {
  console.log('🔄 Deleting old offer and creating fresh one');
  console.log('');

  const client = new EbayClient(config);
  const sku = 'SKU-20251111-001';
  const oldOfferId = '10562573010';

  // Delete old offer
  console.log('Deleting old offer...');
  try {
    await (client as any).request(`/sell/inventory/v1/offer/${oldOfferId}`, {
      method: 'DELETE',
    });
    console.log('✅ Old offer deleted');
  } catch (error: any) {
    console.log('(Old offer already deleted or not found)');
  }

  console.log('');
  console.log('Waiting 2 seconds...');
  await new Promise((resolve) => setTimeout(resolve, 2000));

  // Create fresh offer
  console.log('Creating new offer...');
  const offer: Offer = {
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
    const result = await client.createOffer(offer);
    console.log('✅ New offer created!');
    console.log('Offer ID:', result.offerId);
    console.log('');

    console.log('Publishing...');
    const published = await client.publishOffer(result.offerId);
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

deleteAndRecreate()
  .then((listingId) => {
    console.log('🎊 Success! Your test listing is live!');
    console.log('Listing ID:', listingId);
  })
  .catch(() => {
    process.exit(1);
  });
