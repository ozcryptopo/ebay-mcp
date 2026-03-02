#!/usr/bin/env bun
/**
 * Simplified script to create an offer
 * Requires seller policies to be created manually in Seller Hub first
 */

import { EbayClient } from '../src/lib/ebay-client';
import type { Offer } from '../src/types/ebay';

const config = {
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: (process.env.EBAY_ENV as 'sandbox' | 'production') || 'sandbox',
};

async function createOffer() {
  console.log('📋 Creating offer for BlueAir filter listing');
  console.log('Environment:', config.environment);
  console.log('');

  const client = new EbayClient(config);
  const sku = 'SKU-20251111-001';

  // For sandbox testing, you'll need to create these policies manually
  // Go to: https://sandbox.ebay.com/ → Seller Hub → Business Policies
  console.log('⚠️  IMPORTANT: You need to create seller policies first!');
  console.log('');
  console.log('Steps:');
  console.log('1. Log in to sandbox: https://sandbox.ebay.com/');
  console.log('2. Go to: Seller Hub → Account → Business Policies');
  console.log('3. Create three policies:');
  console.log('   a) Payment Policy (immediate payment required)');
  console.log('   b) Return Policy (30-day returns accepted)');
  console.log('   c) Shipping/Fulfillment Policy (free shipping, USPS Ground)');
  console.log('4. After creating, note down the policy IDs');
  console.log('5. Edit this script and add your policy IDs below');
  console.log('');
  console.log('📝 For now, I\'ll create a minimal offer without policies...');
  console.log('   (This will create a draft but won\'t be publishable until policies are added)');
  console.log('');

  // Create offer with minimal data
  // Note: This will fail if policies are required, which they usually are
  const offer: Offer = {
    sku,
    marketplaceId: 'EBAY_US',
    format: 'FIXED_PRICE',
    availableQuantity: 1,
    categoryId: '71240', // Air Purifiers
    listingDescription: `<h2>Blueair Blue Pure 411 Genuine Replacement Filter - New & Sealed</h2>
<p>Genuine Blueair replacement filter for Blue Pure 411, 411+, and 411 Auto air purifiers.</p>`,
    listingPolicies: {
      // You'll need to replace these with your actual policy IDs
      paymentPolicyId: 'PAYMENT_POLICY_ID_HERE',
      returnPolicyId: 'RETURN_POLICY_ID_HERE',
      fulfillmentPolicyId: 'FULFILLMENT_POLICY_ID_HERE',
    },
    pricingSummary: {
      price: {
        value: '18.95',
        currency: 'USD',
      },
    },
  };

  try {
    const result = await client.createOffer(offer);
    console.log('✅ Offer created successfully!');
    console.log('Offer ID:', result.offerId);
    console.log('');
    console.log('📝 Next step: Publish the listing');
    console.log('   This will make it live on eBay sandbox');
    console.log('');
    console.log(`Run: bun run scripts/publish-offer.ts ${result.offerId}`);
    return result.offerId;
  } catch (error: any) {
    if (error.message.includes('POLICY_ID_HERE')) {
      console.log('');
      console.log('❌ Policy IDs not configured!');
      console.log('Please create policies in Seller Hub and update this script with the IDs.');
    } else {
      console.error('❌ Error creating offer:',  error.message);
    }
    throw error;
  }
}

createOffer()
  .then((offerId) => {
    if (offerId) {
      console.log('');
      console.log('🎉 Ready to publish!');
      console.log('Offer ID:', offerId);
    }
  })
  .catch((error) => {
    // Expected to fail without proper policy IDs
  });
