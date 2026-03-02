#!/usr/bin/env bun
/**
 * Create Tommy Hilfiger bomber jacket listing on eBay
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
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/tommy-hilfiger-bomber/IMG_1279.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/tommy-hilfiger-bomber/IMG_1280.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/tommy-hilfiger-bomber/IMG_1281.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/tommy-hilfiger-bomber/IMG_1282.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/tommy-hilfiger-bomber/IMG_1283.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/tommy-hilfiger-bomber/IMG_1284.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/tommy-hilfiger-bomber/IMG_1285.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/tommy-hilfiger-bomber/IMG_1286.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/tommy-hilfiger-bomber/IMG_1287.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/tommy-hilfiger-bomber/IMG_1288.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/tommy-hilfiger-bomber/IMG_1289.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/tommy-hilfiger-bomber/IMG_1290.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/tommy-hilfiger-bomber/IMG_1291.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/tommy-hilfiger-bomber/IMG_1292.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/tommy-hilfiger-bomber/IMG_1293.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/tommy-hilfiger-bomber/IMG_1294.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/tommy-hilfiger-bomber/IMG_1295.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/tommy-hilfiger-bomber/IMG_1296.jpg',
  'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/tommy-hilfiger-bomber/IMG_1297.jpg',
];

async function createListing() {
  const sku = 'tommy-hilfiger-bomber-small';

  console.log('📝 Creating Tommy Hilfiger bomber jacket listing...');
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
      title: 'Tommy Hilfiger Bomber Jacket Mens Small Red Nylon Padded University Panther',
      description: `
<h2>Tommy Hilfiger University Panther Bomber Jacket</h2>

<p><strong>Size:</strong> Men's Small</p>
<p><strong>Color:</strong> Red</p>
<p><strong>Material:</strong> Nylon (Padded)</p>
<p><strong>Condition:</strong> Pre-owned, Good condition</p>

<h3>Description:</h3>
<p>This Tommy Hilfiger bomber jacket features the University Panther design in a vibrant red color. The jacket is made from durable nylon material with comfortable padding for warmth. It's in good pre-owned condition with minimal signs of wear.</p>

<p><strong>Features:</strong></p>
<ul>
  <li>Classic bomber jacket style</li>
  <li>Padded nylon construction</li>
  <li>University Panther design</li>
  <li>Full zip closure</li>
  <li>Ribbed cuffs and hem</li>
  <li>Front pockets</li>
</ul>

<p><strong>Note:</strong> This is a pre-owned item. Please review all photos carefully for condition details.</p>

<h3>Shipping:</h3>
<ul>
  <li>FREE USPS Ground shipping</li>
  <li>Ships within 1 business day</li>
  <li>Carefully packaged for safe delivery</li>
</ul>

<h3>Details:</h3>
<ul>
  <li>Brand: Tommy Hilfiger</li>
  <li>Size: Men's Small</li>
  <li>Type: Bomber Jacket</li>
  <li>Color: Red</li>
  <li>Material: Nylon</li>
  <li>Style: Casual, University</li>
</ul>

<p>From a smoke-free, pet-free home.</p>
      `.trim(),
      aspects: {
        Brand: ['Tommy Hilfiger'],
        Size: ['S'],
        'Size Type': ['Regular'],
        Department: ['Men'],
        Type: ['Bomber Jacket'],
        Style: ['Bomber'],
        Color: ['Red'],
        Material: ['Nylon'],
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
    categoryId: '57988', // Men's Coats & Jackets
    listingPolicies: {
      fulfillmentPolicyId: '318955549021', // free USPS Ground Advantage
      paymentPolicyId: '292747358021', // Immediate payment required
      returnPolicyId: '318955372021', // 30 day returns
    },
    pricingSummary: {
      price: {
        value: '50.00',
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
  console.log(`Price: $50.00`);
}

createListing().catch((error) => {
  console.error('❌ Error creating listing:', error.message);
  if (error.message.includes('eBay API error')) {
    console.error(error.message);
  }
  process.exit(1);
});
