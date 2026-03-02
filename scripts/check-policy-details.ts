#!/usr/bin/env bun
/**
 * Check the fulfillment policy details
 */

import { EbayClient } from '../src/lib/ebay-client';

const config = {
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: (process.env.EBAY_ENV as 'sandbox' | 'production') || 'sandbox',
};

async function checkPolicy() {
  console.log('🔍 Checking fulfillment policy details');
  console.log('');

  const client = new EbayClient(config);
  const policyId = '292747455021';

  try {
    const policy = await (client as any).request(
      `/sell/account/v1/fulfillment_policy/${policyId}`
    );
    console.log('Policy details:');
    console.log(JSON.stringify(policy, null, 2));
  } catch (error: any) {
    console.error('❌ Error:', error.message);

    // Try getting all policies
    console.log('');
    console.log('Trying to get all fulfillment policies...');
    try {
      const allPolicies = await client.getFulfillmentPolicies();
      console.log('All policies:');
      console.log(JSON.stringify(allPolicies, null, 2));
    } catch (e: any) {
      console.error('Also failed:', e.message);
    }
  }
}

checkPolicy();
