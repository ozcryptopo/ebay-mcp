#!/usr/bin/env bun
/**
 * Test eBay API connection with sandbox credentials
 */

import { EbayClient } from './src/lib/ebay-client';
import type { EbayConfig } from './src/types/ebay';

// Load environment
const config: EbayConfig = {
  clientId: process.env.EBAY_API_CLIENT || '',
  clientSecret: process.env.EBAY_API_SECRET || '',
  refreshToken: process.env.EBAY_REFRESH_TOKEN || process.env.EBAY_OAUTH_APPLICATION_TOKEN || '',
  environment: 'sandbox',
};

console.log('🧪 Testing eBay Sandbox Connection\n');
console.log('Environment:', config.environment);
console.log('Client ID:', config.clientId ? '✓ Present' : '✗ Missing');
console.log('Client Secret:', config.clientSecret ? '✓ Present' : '✗ Missing');
console.log('Token:', config.refreshToken ? '✓ Present' : '✗ Missing');
console.log('');

if (!config.clientId || !config.clientSecret) {
  console.error('❌ Missing credentials in .env.local');
  process.exit(1);
}

const client = new EbayClient(config);

async function testConnection() {
  try {
    console.log('📡 Testing API connection...');
    console.log('Fetching seller policies...\n');

    // Try to get fulfillment policies (this will test auth + API access)
    const policies = await client.getFulfillmentPolicies();

    console.log('✅ Connection successful!');
    console.log('\nFulfillment Policies:');

    if (policies.fulfillmentPolicies && policies.fulfillmentPolicies.length > 0) {
      policies.fulfillmentPolicies.forEach((policy: any, i: number) => {
        console.log(`  ${i + 1}. ${policy.name || 'Unnamed Policy'}`);
        console.log(`     ID: ${policy.fulfillmentPolicyId}`);
      });
    } else {
      console.log('  ⚠️  No policies configured yet');
      console.log('  💡 Create policies at: https://sandbox.ebay.com/sh/policies');
    }

    console.log('\n✅ Sandbox credentials are working correctly!');
    console.log('\nNext steps:');
    console.log('1. Set up seller policies at https://sandbox.ebay.com/sh/policies');
    console.log('2. Try creating a test listing');
    console.log('3. Run /ebay-status in Claude Code');

  } catch (error: any) {
    console.error('\n❌ Connection failed!');
    console.error('Error:', error.message);

    if (error.message.includes('401') || error.message.includes('Unauthorized')) {
      console.error('\n💡 Authentication issue detected.');
      console.error('   The token might be expired or invalid.');
      console.error('   Run: bun run auth');
      console.error('   to get a fresh user access token.');
    } else if (error.message.includes('403') || error.message.includes('Forbidden')) {
      console.error('\n💡 Permission issue detected.');
      console.error('   Your app may need additional scopes or approval.');
    } else {
      console.error('\n💡 Check your credentials in .env.local');
    }

    process.exit(1);
  }
}

testConnection();
