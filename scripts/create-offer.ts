#!/usr/bin/env bun
/**
 * Script to create an offer for the BlueAir filter listing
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
  console.log('');

  const client = new EbayClient(config);
  const sku = 'SKU-20251111-001';

  // First, let's try to get policies
  console.log('🔍 Checking for seller policies...');

  try {
    const [fulfillmentPolicies, paymentPolicies, returnPolicies] = await Promise.all([
      client.getFulfillmentPolicies(),
      client.getPaymentPolicies(),
      client.getReturnPolicies(),
    ]);

    console.log('Fulfillment policies:', fulfillmentPolicies.fulfillmentPolicies?.length || 0);
    console.log('Payment policies:', paymentPolicies.paymentPolicies?.length || 0);
    console.log('Return policies:', returnPolicies.returnPolicies?.length || 0);
    console.log('');

    if (!fulfillmentPolicies.fulfillmentPolicies || fulfillmentPolicies.fulfillmentPolicies.length === 0) {
      console.log('');
      console.log('⚠️  No fulfillment policies found!');
      console.log('You need to create seller policies at: https://www.ebay.com/sh/policies');
      console.log('');
      console.log('For sandbox testing, you need to:');
      console.log('1. Log in to sandbox: https://sandbox.ebay.com/');
      console.log('2. Go to Seller Hub → Business Policies');
      console.log('3. Create:');
      console.log('   - Payment policy (Immediate payment required)');
      console.log('   - Return policy (30-day returns accepted)');
      console.log('   - Shipping policy (Free USPS Ground Advantage)');
      console.log('');
      console.log('Once policies are created, run this script again.');
      return;
    }

    const fulfillmentPolicy = fulfillmentPolicies.fulfillmentPolicies[0];
    const paymentPolicy = paymentPolicies.paymentPolicies?.[0];
    const returnPolicy = returnPolicies.returnPolicies?.[0];

    if (!fulfillmentPolicy || !paymentPolicy || !returnPolicy) {
      console.log('⚠️  Missing required policies. You need all three:');
      console.log('   - Payment policy:', paymentPolicy ? '✅' : '❌');
      console.log('   - Return policy:', returnPolicy ? '✅' : '❌');
      console.log('   - Fulfillment policy:', fulfillmentPolicy ? '✅' : '❌');
      return;
    }

    console.log('✅ All required policies found!');
    console.log('');
    console.log('Creating offer with:');
    console.log('  Payment Policy:', paymentPolicy.name);
    console.log('  Return Policy:', returnPolicy.name);
    console.log('  Fulfillment Policy:', fulfillmentPolicy.name);
    console.log('');

    const offer: Offer = {
      sku,
      marketplaceId: 'EBAY_US',
      format: 'FIXED_PRICE',
      availableQuantity: 1,
      categoryId: '71240', // Air Purifiers
      listingDescription: 'Genuine Blueair Blue Pure 411 replacement filter, new and sealed.',
      listingPolicies: {
        paymentPolicyId: paymentPolicy.paymentPolicyId,
        returnPolicyId: returnPolicy.returnPolicyId,
        fulfillmentPolicyId: fulfillmentPolicy.fulfillmentPolicyId,
      },
      pricingSummary: {
        price: {
          value: '18.95',
          currency: 'USD',
        },
      },
    };

    const result = await client.createOffer(offer);
    console.log('✅ Offer created successfully!');
    console.log('Offer ID:', result.offerId);
    console.log('');
    console.log('📝 Next step: Publish the listing');
    console.log(`Run: bun run scripts/publish-offer.ts ${result.offerId}`);

    return result.offerId;
  } catch (error: any) {
    console.error('❌ Error:', error.message);

    if (error.message.includes('404')) {
      console.log('');
      console.log('💡 Tip: The getPolicies endpoint might not be available.');
      console.log('Try creating policies manually in Seller Hub first.');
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
    console.error('');
    console.error('💥 Failed:', error.message);
    process.exit(1);
  });
