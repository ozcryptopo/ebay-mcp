#!/usr/bin/env bun
/**
 * Script to recreate the offer with storefront location
 */

import { EbayClient } from '../src/lib/ebay-client';
import type { Offer } from '../src/types/ebay';

const config = {
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: (process.env.EBAY_ENV as 'sandbox' | 'production') || 'sandbox',
};

async function recreateOffer() {
  console.log('📋 Recreating offer with location information');
  console.log('');

  const client = new EbayClient(config);
  const sku = 'SKU-20251111-001';

  // Delete the old offer first
  try {
    console.log('Withdrawing old offer...');
    await client.withdrawOffer('10562573010');
    console.log('✅ Old offer withdrawn');
  } catch (error) {
    console.log('(Old offer already withdrawn or not found)');
  }

  console.log('');
  console.log('Creating new offer with location...');

  const offer: any = {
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

<p><strong>Free USPS Ground Advantage shipping • Ships within 1 business day • 30-day returns accepted</strong></p>`,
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
    // Add storefront location
    storeFrontLocation: {
      address: {
        addressLine1: '123 Main Street',
        city: 'San Francisco',
        stateOrProvince: 'CA',
        postalCode: '94102',
        country: 'US',
      },
    },
  };

  try {
    const result = await client.createOffer(offer as Offer);
    console.log('');
    console.log('✅ New offer created!');
    console.log('Offer ID:', result.offerId);
    console.log('');
    console.log('Now publishing...');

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

recreateOffer()
  .then((listingId) => {
    console.log('🎊 Success! Your first test listing is live!');
    console.log('Listing ID:', listingId);
  })
  .catch(() => {
    process.exit(1);
  });
