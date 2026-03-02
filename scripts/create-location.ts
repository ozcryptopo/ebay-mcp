#!/usr/bin/env bun
/**
 * Script to create a merchant location (inventory location)
 */

import { EbayClient } from '../src/lib/ebay-client';

const config = {
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: (process.env.EBAY_ENV as 'sandbox' | 'production') || 'sandbox',
};

async function createLocation() {
  console.log('📍 Creating merchant location');
  console.log('');

  const client = new EbayClient(config);
  const locationKey = 'warehouse-sf';

  const location = {
    location: {
      address: {
        addressLine1: '123 Main Street',
        city: 'San Francisco',
        stateOrProvince: 'CA',
        postalCode: '94102',
        country: 'US',
      },
    },
    locationInstructions: 'Main warehouse location',
    name: 'San Francisco Warehouse',
    merchantLocationStatus: 'ENABLED',
    locationTypes: ['WAREHOUSE'],
  };

  try {
    // Create location via API
    const response = await (client as any).request(
      `/sell/inventory/v1/location/${locationKey}`,
      {
        method: 'POST',
        body: JSON.stringify(location),
      }
    );

    console.log('✅ Location created!');
    console.log('Location Key:', locationKey);
    console.log('');
    console.log('Now update the offer to use this location key');

    return locationKey;
  } catch (error: any) {
    console.error('❌ Error:', error.message);

    // Try to get existing locations
    console.log('');
    console.log('Attempting to retrieve existing locations...');
    try {
      const locations = await (client as any).request('/sell/inventory/v1/location');
      console.log('Existing locations:', JSON.stringify(locations, null, 2));
    } catch (e) {
      console.log('Could not retrieve locations');
    }

    throw error;
  }
}

createLocation()
  .then((key) => {
    console.log('Location key:', key);
  })
  .catch(() => {
    process.exit(1);
  });
