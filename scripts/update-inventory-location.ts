#!/usr/bin/env bun
/**
 * Script to update the inventory item with location information
 */

import { EbayClient } from '../src/lib/ebay-client';

const config = {
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: (process.env.EBAY_ENV as 'sandbox' | 'production') || 'sandbox',
};

async function updateInventory() {
  console.log('📦 Updating inventory item with location');
  console.log('');

  const client = new EbayClient(config);
  const sku = 'SKU-20251111-001';

  // Get the existing inventory item
  const existing = await client.getInventoryItem(sku);
  console.log('Retrieved existing inventory item');

  // Update with location
  const updated = {
    ...existing,
    availability: {
      ...existing.availability,
      shipToLocationAvailability: {
        ...existing.availability.shipToLocationAvailability,
        quantity: 1,
      },
    },
  };

  // Add location if not present
  (updated as any).location = {
    address: {
      addressLine1: '123 Main St',
      city: 'San Francisco',
      stateOrProvince: 'CA',
      postalCode: '94102',
      country: 'US',
    },
  };

  await client.createInventoryItem(sku, updated);
  console.log('✅ Inventory item updated with location');
  console.log('');
  console.log('Now try publishing again:');
  console.log('  bun run scripts/publish-offer.ts 10562573010');
}

updateInventory().catch((error) => {
  console.error('❌ Error:', error.message);
  process.exit(1);
});
