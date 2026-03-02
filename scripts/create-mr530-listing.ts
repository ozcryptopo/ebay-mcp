#!/usr/bin/env bun
/**
 * Create New Balance MR530EWB listing on eBay
 */

import { EbayClient } from '../src/lib/ebay-client';
import type { EbayConfig, InventoryItem, Offer } from '../src/types/ebay';

// Configure eBay client for production
const config: EbayConfig = {
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  devId: process.env.EBAY_DEV_ID!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: 'production',
};

const client = new EbayClient(config);

// Photo URLs from R2
const photoUrls = [
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/nb-mr530ewb/IMG_5598.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/nb-mr530ewb/IMG_5599.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/nb-mr530ewb/IMG_5600.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/nb-mr530ewb/IMG_5601.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/nb-mr530ewb/IMG_5602.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/nb-mr530ewb/IMG_5603.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/nb-mr530ewb/IMG_5604.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/nb-mr530ewb/IMG_5605.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/nb-mr530ewb/IMG_5606.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/nb-mr530ewb/IMG_5610.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/nb-mr530ewb/IMG_5612.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/nb-mr530ewb/IMG_5613.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/nb-mr530ewb/IMG_5614.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/nb-mr530ewb/IMG_5615.jpg',
];

async function createListing() {
  const sku = 'nb-mr530ewb-11d';

  console.log('📝 Creating New Balance MR530EWB listing...');
  console.log('');

  // Step 1: Create inventory item
  console.log('1️⃣ Creating inventory item...');

  const inventoryItem: InventoryItem = {
    availability: {
      shipToLocationAvailability: {
        quantity: 1,
      },
    },
    condition: 'USED_EXCELLENT',
    product: {
      title: 'New Balance 530 MR530EWB Mens Size 11 Athletic Sneakers Gray White',
      description: `
<h2>New Balance 530 MR530EWB Athletic Sneakers</h2>

<p><strong>Size:</strong> Men's 11D</p>
<p><strong>Color:</strong> Gray/White</p>
<p><strong>Condition:</strong> Pre-owned, Excellent condition</p>

<h3>Description:</h3>
<p>These New Balance 530 sneakers are in excellent pre-owned condition with minimal signs of wear. The shoes have been well-maintained and are ready for a new owner.</p>

<p><strong>Note:</strong> Original box is not included. Shoes will be carefully packaged and double-boxed for safe shipping.</p>

<h3>Shipping:</h3>
<ul>
  <li>FREE USPS Ground shipping</li>
  <li>Ships within 1 business day</li>
  <li>Carefully packaged in double box</li>
</ul>

<h3>Details:</h3>
<ul>
  <li>Brand: New Balance</li>
  <li>Model: 530 MR530EWB</li>
  <li>Size: Men's 11D (US)</li>
  <li>Department: Men</li>
  <li>Type: Athletic Sneakers</li>
  <li>Style: Retro Running</li>
  <li>Colorway: Gray/White</li>
</ul>

<p>From a smoke-free, pet-free home.</p>
      `.trim(),
      aspects: {
        Brand: ['New Balance'],
        'US Shoe Size': ['11'],
        Model: ['530'],
        Style: ['Athletic Sneakers'],
        Department: ['Men'],
        Type: ['Athletic'],
        Color: ['Gray'],
      },
      imageUrls: photoUrls,
    },
  };

  await client.createInventoryItem(sku, inventoryItem);
  console.log('✅ Inventory item created');
  console.log('');

  // Step 2: Create offer
  console.log('2️⃣ Creating offer...');

  const offer: Offer = {
    sku,
    marketplaceId: 'EBAY_US',
    format: 'FIXED_PRICE',
    availableQuantity: 1,
    categoryId: '15709', // Athletic Shoes for Men
    listingPolicies: {
      fulfillmentPolicyId: '314851459020',
      paymentPolicyId: '314842894020',
      returnPolicyId: '318955372021',
    },
    pricingSummary: {
      price: {
        value: '96.00',
        currency: 'USD',
      },
    },
    merchantLocationKey: 'brooklyn-home',
  };

  const { offerId } = await client.createOffer(offer);
  console.log(`✅ Offer created: ${offerId}`);
  console.log('');

  // Step 3: Publish offer
  console.log('3️⃣ Publishing offer...');

  const { listingId } = await client.publishOffer(offerId);
  console.log(`✅ Listing published!`);
  console.log('');

  console.log('🎉 Success!');
  console.log(`Listing ID: ${listingId}`);
  console.log(`Listing URL: https://www.ebay.com/itm/${listingId}`);
  console.log(`Price: $96.00`);
}

createListing().catch((error) => {
  console.error('❌ Error creating listing:', error.message);
  if (error.message.includes('eBay API error')) {
    console.error(error.message);
  }
  process.exit(1);
});
