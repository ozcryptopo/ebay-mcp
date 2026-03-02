#!/usr/bin/env bun
/**
 * Update inventory item with package weight and dimensions
 */

import { EbayClient } from '../src/lib/ebay-client';

const config = {
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: (process.env.EBAY_ENV as 'sandbox' | 'production') || 'sandbox',
};

async function updateInventory() {
  console.log('📦 Updating inventory with package details');
  console.log('');

  const client = new EbayClient(config);
  const sku = 'SKU-20251111-001';

  const existing = await client.getInventoryItem(sku);
  console.log('Retrieved existing inventory');

  const updated = {
    ...existing,
    packageWeightAndSize: {
      dimensions: {
        height: 5,
        length: 8,
        width: 8,
        unit: 'INCH' as const,
      },
      weight: {
        value: 1,
        unit: 'POUND' as const,
      },
    },
  };

  await client.createInventoryItem(sku, updated as any);
  console.log('✅ Inventory updated with package details');
  console.log('');
  console.log('Now trying to publish...');

  // Try to publish the existing offer
  const offerId = '10562614010';
  try {
    const published = await client.publishOffer(offerId);
    console.log('');
    console.log('🎉 Listing published successfully!');
    console.log('Listing ID:', published.listingId);
    console.log('');
    console.log('View it at:');
    console.log(`https://www.sandbox.ebay.com/itm/${published.listingId}`);
    return published.listingId;
  } catch (error: any) {
    console.error('');
    console.error('❌ Publish error:', error.message);
    throw error;
  }
}

updateInventory()
  .then((listingId) => {
    if (listingId) {
      console.log('🎊 Success!');
    }
  })
  .catch(() => {
    process.exit(1);
  });
