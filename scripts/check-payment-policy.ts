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

async function checkPolicies() {
  console.log('🔍 Checking payment policies...\n');

  const policies = await client.getPaymentPolicies('EBAY_US');
  console.log('Payment Policies:');
  console.log(JSON.stringify(policies, null, 2));
}

checkPolicies().catch(console.error);
