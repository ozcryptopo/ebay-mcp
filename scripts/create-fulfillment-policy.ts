#!/usr/bin/env bun
/**
 * Create a fulfillment policy programmatically
 */

import { EbayClient } from '../src/lib/ebay-client';

const config = {
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: (process.env.EBAY_ENV as 'sandbox' | 'production') || 'sandbox',
};

async function createPolicy() {
  console.log('📋 Creating fulfillment policy via API');
  console.log('');

  const client = new EbayClient(config);

  const policy = {
    name: 'API Created - Free Priority Mail',
    description: 'Free USPS Priority Mail with 1 day handling',
    marketplaceId: 'EBAY_US',
    categoryTypes: [
      {
        name: 'ALL_EXCLUDING_MOTORS_VEHICLES',
      },
    ],
    handlingTime: {
      value: 1,
      unit: 'BUSINESS_DAY',
    },
    shippingOptions: [
      {
        costType: 'FLAT_RATE',
        optionType: 'DOMESTIC',
        shippingServices: [
          {
            freeShipping: true,
            shippingCarrierCode: 'USPS',
            shippingServiceCode: 'USPSPriority',
            shipToLocations: {
              regionIncluded: [
                {
                  regionName: 'US',
                  regionType: 'COUNTRY',
                },
              ],
            },
          },
        ],
      },
    ],
  };

  try {
    const result = await (client as any).request('/sell/account/v1/fulfillment_policy', {
      method: 'POST',
      body: JSON.stringify(policy),
    });

    console.log('✅ Fulfillment policy created!');
    console.log('Policy ID:', result.fulfillmentPolicyId);
    console.log('');
    console.log('Now use this ID to create the offer:');
    console.log(result.fulfillmentPolicyId);

    return result.fulfillmentPolicyId;
  } catch (error: any) {
    console.error('❌ Error:', error.message);
    throw error;
  }
}

createPolicy()
  .then((policyId) => {
    console.log('');
    console.log('Use this policy ID:', policyId);
  })
  .catch(() => {
    process.exit(1);
  });
