#!/usr/bin/env bun
/**
 * Check what scopes are in the current access token
 */

import { TokenManager } from '../src/lib/token-manager';
import type { EbayConfig } from '../src/types/ebay';

const config: EbayConfig = {
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: 'sandbox',
};

const tokenManager = new TokenManager(config);

console.log('🔍 Getting access token and checking scopes...\n');

try {
  const accessToken = await tokenManager.getAccessToken();

  // Decode the JWT to see the scopes
  const parts = accessToken.split('.');
  if (parts.length === 3) {
    const payload = JSON.parse(atob(parts[1]));
    console.log('📋 Token Payload:');
    console.log(JSON.stringify(payload, null, 2));

    if (payload.scope) {
      console.log('\n✅ Scopes in token:', payload.scope);
    }
  } else {
    console.log('Access Token (not JWT format):', accessToken.substring(0, 100) + '...');
  }
} catch (error: any) {
  console.error('❌ Error:', error.message);
}
