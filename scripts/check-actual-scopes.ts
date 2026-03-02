#!/usr/bin/env bun
/**
 * Check what scopes the current token actually has by testing different API endpoints
 */

import { EbayClient } from '../src/lib/ebay-client';
import type { EbayConfig } from '../src/types/ebay';

const config: EbayConfig = {
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: 'production',
};

const client = new EbayClient(config);

console.log('🔍 Checking Which API Scopes Are Actually Authorized\n');

const tests = [
  {
    name: 'sell.inventory (read)',
    test: async () => {
      // Try to get inventory items
      await client.request('/sell/inventory/v1/inventory_item?limit=1');
    }
  },
  {
    name: 'sell.fulfillment (read)',
    test: async () => {
      // Try to get orders
      await client.request('/sell/fulfillment/v1/order?limit=1');
    }
  },
  {
    name: 'sell.account (read)',
    test: async () => {
      // Try to get fulfillment policies
      await client.getFulfillmentPolicies();
    }
  },
  {
    name: 'sell.marketing (read)',
    test: async () => {
      // Try to get campaigns
      await client.request('/sell/marketing/v1/campaign?limit=1');
    }
  }
];

for (const { name, test } of tests) {
  try {
    await test();
    console.log(`✅ ${name} - AUTHORIZED`);
  } catch (error: any) {
    if (error.message.includes('403') || error.message.includes('Insufficient permissions')) {
      console.log(`❌ ${name} - NOT AUTHORIZED (403 Forbidden)`);
    } else if (error.message.includes('404')) {
      console.log(`✅ ${name} - AUTHORIZED (no data, but scope works)`);
    } else {
      console.log(`❓ ${name} - ${error.message.substring(0, 60)}`);
    }
  }
}

console.log('\n📋 Summary:');
console.log('If sell.account shows "NOT AUTHORIZED", the scope is missing from your token.');
console.log('This means the OAuth flow did not grant that scope.');
