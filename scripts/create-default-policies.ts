#!/usr/bin/env bun
/**
 * Create default business policies for jtothadub's eBay store
 * Designed for men's clothing and sneakers (Nike focus)
 */

import { EbayClient } from '../src/lib/ebay-client';
import type { EbayConfig } from '../src/types/ebay';

const config: EbayConfig = {
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: 'sandbox',
};

const client = new EbayClient(config);

console.log('🏪 Creating Default Business Policies for jtothadub\n');

try {
  // 1. Create Fulfillment Policy (Free USPS Ground Advantage)
  console.log('📦 Creating fulfillment policy...');
  const fulfillmentPolicy = await client.createFulfillmentPolicy({
    name: 'Free USPS Ground Advantage',
    description: 'Free shipping via USPS Ground Advantage',
    marketplaceId: 'EBAY_US',
    categoryTypes: [
      {
        name: 'ALL_EXCLUDING_MOTORS_VEHICLES'
      }
    ],
    handlingTime: {
      unit: 'DAY',
      value: 1
    },
    shippingOptions: [
      {
        costType: 'FLAT_RATE',
        optionType: 'DOMESTIC',
        shippingServices: [
          {
            shippingCarrierCode: 'USPS',
            shippingServiceCode: 'USPSGroundAdvantage',
            freeShipping: true,
            shippingCost: {
              value: '0.00',
              currency: 'USD'
            }
          }
        ]
      }
    ],
    freightShipping: false
  });

  console.log(`✅ Fulfillment policy created: ${fulfillmentPolicy.fulfillmentPolicyId}\n`);

  // 2. Create Payment Policy (Immediate payment required)
  console.log('💳 Creating payment policy...');
  const paymentPolicy = await client.createPaymentPolicy({
    name: 'Immediate Payment Required',
    description: 'Payment must be received immediately',
    marketplaceId: 'EBAY_US',
    categoryTypes: [
      {
        name: 'ALL_EXCLUDING_MOTORS_VEHICLES'
      }
    ],
    immediatePay: true
  });

  console.log(`✅ Payment policy created: ${paymentPolicy.paymentPolicyId}\n`);

  // 3. Create Return Policy (30-day returns, buyer pays shipping)
  console.log('🔄 Creating return policy...');
  const returnPolicy = await client.createReturnPolicy({
    name: '30-Day Returns',
    description: 'Buyer pays return shipping',
    marketplaceId: 'EBAY_US',
    categoryTypes: [
      {
        name: 'ALL_EXCLUDING_MOTORS_VEHICLES'
      }
    ],
    returnsAccepted: true,
    returnPeriod: {
      unit: 'DAY',
      value: 30
    },
    returnShippingCostPayer: 'BUYER',
    refundMethod: 'MONEY_BACK'
  });

  console.log(`✅ Return policy created: ${returnPolicy.returnPolicyId}\n`);

  // Summary
  console.log('🎉 All policies created successfully!\n');
  console.log('📋 Policy IDs for reference:');
  console.log(`   Fulfillment: ${fulfillmentPolicy.fulfillmentPolicyId}`);
  console.log(`   Payment:     ${paymentPolicy.paymentPolicyId}`);
  console.log(`   Return:      ${returnPolicy.returnPolicyId}`);
  console.log('\n💡 You can now use these policy IDs when creating offers!');

} catch (error: any) {
  console.error('❌ Error:', error.message);

  if (error.message.includes('already exists') || error.message.includes('duplicate')) {
    console.log('\n💡 Policies may already exist. Try fetching existing policies with:');
    console.log('   bun run scripts/test-policies.ts');
  }

  if (error.message.includes('403') || error.message.includes('Forbidden')) {
    console.error('\n⚠️  Access denied. Make sure you:');
    console.error('   1. Ran "bun run auth" with the sell.account scope');
    console.error('   2. Have valid credentials in .env.local');
  }
}
