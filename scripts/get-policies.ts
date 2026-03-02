#!/usr/bin/env bun
/**
 * Script to retrieve seller policy IDs
 */

import { EbayClient } from '../src/lib/ebay-client';

const config = {
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: (process.env.EBAY_ENV as 'sandbox' | 'production') || 'sandbox',
};

async function getPolicies() {
  console.log('🔍 Retrieving seller policies...');
  console.log('');

  const client = new EbayClient(config);

  try {
    const [fulfillmentPolicies, paymentPolicies, returnPolicies] = await Promise.all([
      client.getFulfillmentPolicies(),
      client.getPaymentPolicies(),
      client.getReturnPolicies(),
    ]);

    console.log('📦 Fulfillment Policies:');
    if (fulfillmentPolicies.fulfillmentPolicies && fulfillmentPolicies.fulfillmentPolicies.length > 0) {
      fulfillmentPolicies.fulfillmentPolicies.forEach((policy: any) => {
        console.log(`  - ${policy.name} (ID: ${policy.fulfillmentPolicyId})`);
      });
    } else {
      console.log('  None found');
    }
    console.log('');

    console.log('💳 Payment Policies:');
    if (paymentPolicies.paymentPolicies && paymentPolicies.paymentPolicies.length > 0) {
      paymentPolicies.paymentPolicies.forEach((policy: any) => {
        console.log(`  - ${policy.name} (ID: ${policy.paymentPolicyId})`);
      });
    } else {
      console.log('  None found');
    }
    console.log('');

    console.log('↩️  Return Policies:');
    if (returnPolicies.returnPolicies && returnPolicies.returnPolicies.length > 0) {
      returnPolicies.returnPolicies.forEach((policy: any) => {
        console.log(`  - ${policy.name} (ID: ${policy.returnPolicyId})`);
      });
    } else {
      console.log('  None found');
    }
    console.log('');

    // Return the first of each for offer creation
    if (
      fulfillmentPolicies.fulfillmentPolicies?.[0] &&
      paymentPolicies.paymentPolicies?.[0] &&
      returnPolicies.returnPolicies?.[0]
    ) {
      return {
        fulfillmentPolicyId: fulfillmentPolicies.fulfillmentPolicies[0].fulfillmentPolicyId,
        paymentPolicyId: paymentPolicies.paymentPolicies[0].paymentPolicyId,
        returnPolicyId: returnPolicies.returnPolicies[0].returnPolicyId,
      };
    }

    return null;
  } catch (error: any) {
    console.error('❌ Error:', error.message);
    throw error;
  }
}

getPolicies()
  .then((policies) => {
    if (policies) {
      console.log('✅ All policies found!');
      console.log('Ready to create offer with these policy IDs.');
    } else {
      console.log('⚠️  Some policies are missing.');
    }
  })
  .catch(() => {
    process.exit(1);
  });
