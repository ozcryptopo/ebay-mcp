#!/usr/bin/env bun
import { EbayClient } from '../src/lib/ebay-client';
import type { EbayConfig } from '../src/types/ebay';

const config: EbayConfig = {
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  devId: process.env.EBAY_DEV_ID!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: 'production',
};

const client = new EbayClient(config);

async function researchPricing() {
  console.log('🔍 Researching Tommy Hilfiger bomber jacket pricing...\n');

  const searchQuery = 'Tommy Hilfiger bomber jacket men small';

  const results = await client.searchByKeyword(searchQuery, undefined, undefined, 50);

  if (!results.itemSummaries || results.itemSummaries.length === 0) {
    console.log('No similar items found');
    return;
  }

  console.log(`Found ${results.itemSummaries.length} similar listings:\n`);

  const prices: number[] = [];

  for (const item of results.itemSummaries) {
    if (item.price && item.price.value) {
      const price = parseFloat(item.price.value);
      prices.push(price);
      console.log(`- ${item.title}`);
      console.log(`  Price: $${price}`);
      console.log(`  Condition: ${item.condition || 'Not specified'}`);
      console.log('');
    }
  }

  if (prices.length > 0) {
    const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const competitivePrice = avgPrice * 0.9; // 10% below average

    console.log('📊 Price Analysis:');
    console.log(`  Average: $${avgPrice.toFixed(2)}`);
    console.log(`  Range: $${minPrice.toFixed(2)} - $${maxPrice.toFixed(2)}`);
    console.log(`  Recommended (10% below avg): $${competitivePrice.toFixed(2)}`);
  }
}

researchPricing().catch(console.error);
