#!/usr/bin/env bun
/**
 * Update and publish the existing MR530 offer
 */

import { EbayClient } from '../src/lib/ebay-client';
import type { EbayConfig, Offer } from '../src/types/ebay';

const config: EbayConfig = {
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  devId: process.env.EBAY_DEV_ID!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: 'production',
};

const client = new EbayClient(config);

async function publishOffer() {
  const offerId = '86700783011';
  const sku = 'nb-mr530ewb-11d';

  console.log('📝 Updating and publishing MR530 offer...');
  console.log('');

  // Update the offer with correct return policy
  console.log('1️⃣ Updating offer with correct return policy...');

  const offer: Offer = {
    sku,
    marketplaceId: 'EBAY_US',
    format: 'FIXED_PRICE',
    availableQuantity: 1,
    categoryId: '15709',
    listingPolicies: {
      fulfillmentPolicyId: '318955549021', // free USPS Ground Advantage
      paymentPolicyId: '292747358021', // Immediate payment required
      returnPolicyId: '318955372021', // 30 day returns
    },
    pricingSummary: {
      price: {
        value: '96.00',
        currency: 'USD',
      },
    },
    merchantLocationKey: 'brooklyn-home',
  };

  await client.updateOffer(offerId, offer);
  console.log('✅ Offer updated');
  console.log('');

  // Publish the offer
  console.log('2️⃣ Publishing offer...');

  const { listingId } = await client.publishOffer(offerId);
  console.log(`✅ Listing published!`);
  console.log('');

  console.log('🎉 Success!');
  console.log(`Listing ID: ${listingId}`);
  console.log(`Listing URL: https://www.ebay.com/itm/${listingId}`);
  console.log(`Price: $96.00`);
}

publishOffer().catch((error) => {
  console.error('❌ Error:', error.message);
  if (error.message.includes('eBay API error')) {
    console.error(error.message);
  }
  process.exit(1);
});
