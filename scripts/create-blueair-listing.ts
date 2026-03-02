#!/usr/bin/env bun
/**
 * Script to create BlueAir filter listing in eBay sandbox
 */

import { EbayClient } from '../src/lib/ebay-client';
import type { InventoryItem, Offer } from '../src/types/ebay';

// Read environment variables
const config = {
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: (process.env.EBAY_ENV as 'sandbox' | 'production') || 'sandbox',
};

async function createBlueAirListing() {
  console.log('🚀 Creating BlueAir Filter Listing');
  console.log('Environment:', config.environment);
  console.log('');

  const client = new EbayClient(config);

  // Generate SKU
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const sku = `SKU-${year}${month}${day}-001`;

  console.log('📦 Step 1: Creating inventory item');
  console.log('SKU:', sku);

  const inventoryItem: Omit<InventoryItem, 'sku'> = {
    product: {
      title:
        'Blueair Blue Pure 411 Auto 411+ Genuine Replacement Filter Particle Carbon New',
      description: `<h2>Blueair Blue Pure 411 Genuine Replacement Filter - New & Sealed</h2>
<p>Genuine Blueair replacement filter for Blue Pure 411, 411+, and 411 Auto air purifiers. Never used, still sealed in original plastic packaging with original box included.</p>

<h3>Product Details:</h3>
<ul>
<li>Brand: Blueair</li>
<li>Type: Particle + Carbon Filter</li>
<li>Model: Compatible with Blue Pure 411 / 411+ / 411 Auto</li>
<li>UPC/EAN: 689122009858</li>
<li>EPA Est. No.: 98791-CHN-1</li>
<li>Filter replaces odors and captures fine particles</li>
<li>Designed in Sweden, Made in China</li>
</ul>

<h3>Condition:</h3>
<ul>
<li>Filter is brand new, never installed</li>
<li>Still sealed in original protective plastic wrap</li>
<li>Original box included (box opened but in good condition)</li>
<li>Purchased approximately 1 year ago and stored properly</li>
<li>From smoke-free, pet-free home</li>
</ul>

<h3>What's Included:</h3>
<ul>
<li>1x Genuine Blueair replacement filter (sealed)</li>
<li>Original retail packaging</li>
</ul>

<h3>Shipping:</h3>
<ul>
<li>Free USPS Ground Advantage shipping</li>
<li>Ships within 1 business day</li>
<li>Carefully packaged to prevent damage</li>
</ul>

<p><strong>Why Buy Genuine Blueair Filters?</strong><br>
Genuine filters are independently tested for performance and safety, AHAM verified for CADR ratings, and CARB certified with zero ozone emissions. Third-party filters may not meet these standards.</p>

<p><strong>About the Seller:</strong><br>
jtothadub - 102 items sold, 100% positive feedback. Fast shipping, excellent customer service, 30-day return policy accepted.</p>

<p>Thank you for shopping with us!</p>`,
      aspects: {
        Brand: ['Blueair'],
        Type: ['Replacement Filter'],
        Model: ['Blue Pure 411 / 411+ / 411 Auto'],
        'Compatible Model': [
          'Blue Pure 411',
          'Blue Pure 411+',
          'Blue Pure 411 Auto',
        ],
        'Filter Type': ['Particle + Activated Carbon'],
        UPC: ['689122009858'],
        'Country/Region of Manufacture': ['China'],
        Features: ['Activated Carbon', 'Particle Filter'],
        Color: ['White'],
      },
      // Note: For sandbox, we'll use placeholder image URLs
      // In production, you'd upload actual images first
      imageUrls: [
        'https://i.ebayimg.com/images/g/AAOSwux2ZQYJ/s-l1600.jpg',
        'https://i.ebayimg.com/images/g/AAOSwux2ZQYJ/s-l1600.jpg',
      ],
    },
    condition: 'NEW',
    conditionDescription:
      'Brand new filter, sealed in original plastic. Box opened but included.',
    availability: {
      shipToLocationAvailability: {
        quantity: 1,
      },
    },
  };

  try {
    await client.createInventoryItem(sku, inventoryItem as InventoryItem);
    console.log('✅ Inventory item created successfully!');
    console.log('');
  } catch (error) {
    console.error('❌ Error creating inventory item:', error);
    throw error;
  }

  // Note: To create an offer, you need to set up seller policies first in Seller Hub
  // For now, we'll just show what the next step would be
  console.log('📝 Step 2: Next steps for creating offer');
  console.log('');
  console.log('To complete the listing, you need to:');
  console.log('1. Set up seller policies at https://www.ebay.com/sh/policies');
  console.log('   - Payment policy');
  console.log('   - Return policy');
  console.log('   - Fulfillment (shipping) policy');
  console.log('');
  console.log('2. Then create an offer with:');
  console.log('   SKU:', sku);
  console.log('   Price: $18.95');
  console.log('   Category: 71240 (Air Purifiers)');
  console.log('   Marketplace: EBAY_US');
  console.log('');
  console.log('Would you like me to help set up policies or create the offer?');

  return sku;
}

// Run the script
createBlueAirListing()
  .then((sku) => {
    console.log('');
    console.log('🎉 Listing creation started!');
    console.log('SKU:', sku);
  })
  .catch((error) => {
    console.error('');
    console.error('💥 Failed to create listing:', error.message);
    process.exit(1);
  });
