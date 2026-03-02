#!/usr/bin/env bun
/**
 * Script to publish an offer to eBay
 * Usage: bun run scripts/publish-offer.ts [offer-id]
 */

import { EbayClient } from '../src/lib/ebay-client';

const config = {
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: (process.env.EBAY_ENV as 'sandbox' | 'production') || 'sandbox',
};

async function publishOffer(offerId: string) {
  console.log('🚀 Publishing offer to eBay');
  console.log('Environment:', config.environment);
  console.log('Offer ID:', offerId);
  console.log('');

  const client = new EbayClient(config);

  try {
    console.log('Publishing...');
    const result = await client.publishOffer(offerId);
    console.log('');
    console.log('✅ Listing published successfully!');
    console.log('Listing ID:', result.listingId);
    console.log('');
    console.log('🎉 Your listing is now LIVE on eBay sandbox!');
    console.log('');
    console.log('View it at:');
    if (config.environment === 'sandbox') {
      console.log(`https://www.sandbox.ebay.com/itm/${result.listingId}`);
    } else {
      console.log(`https://www.ebay.com/itm/${result.listingId}`);
    }
    console.log('');
    return result.listingId;
  } catch (error: any) {
    console.error('');
    console.error('❌ Error publishing offer:', error.message);
    throw error;
  }
}

// Get offer ID from command line argument
const args = process.argv.slice(2);

if (args.length < 1) {
  console.log('Usage: bun run scripts/publish-offer.ts [offer-id]');
  console.log('');
  console.log('Example:');
  console.log('  bun run scripts/publish-offer.ts 10562573010');
  process.exit(1);
}

const [offerId] = args;

publishOffer(offerId)
  .then((listingId) => {
    console.log('🎊 Success! Listing ID:', listingId);
  })
  .catch(() => {
    process.exit(1);
  });
