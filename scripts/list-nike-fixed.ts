import { EbayClient } from '../src/lib/ebay-client';
import type { InventoryItem, Offer } from '../src/types/ebay';

const sku = 'nike-giannis-4-2y-fixed-' + Date.now().toString(36).slice(-4);
const inventoryItem: InventoryItem = {
  availability: {
    shipToLocationAvailability: { quantity: 1 },
  },
  condition: 'NEW',
  product: {
    title: "Nike Giannis Immortality 4 GS Big Kids Basketball Shoes Black 2Y FZ6734-001",
    description: "<h2>Nike Giannis Immortality 4 (GS)</h2><p>Size 2Y - Black/Dark Smoke Grey/White. Brand new in box.</p><p>Style Code: FZ6734-001</p>",
    aspects: {
      Brand: ["Nike"],
      "US Shoe Size": ["2Y"],
      Model: ["Giannis Immortality 4"],
      Department: ["Boys"],
      Color: ["Black"],
      Style: ["Basketball"], // Added required Style field
    },
    imageUrls: [
      'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/nike-giannis-2y/04cf0c6e-110b-4fde-bf0b-9ff7427fe145.jpg',
      'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/nike-giannis-2y/5f65f447-9765-4c36-9e14-c01ce077eaf0.jpg',
      'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/nike-giannis-2y/946a8d23-af60-4eb9-9cb2-ea1754ead85d.jpg',
      'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/nike-giannis-2y/398075b1-8cd3-44ab-badd-8591a5e0b193.jpg',
      'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/nike-giannis-2y/9080b30c-7985-4a1e-8c95-3b6f0330ea65.jpg',
      'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/nike-giannis-2y/1faee7e6-45de-49c1-88a9-9f33437e70d0.jpg',
      'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/nike-giannis-2y/7d85aeb3-6c11-4e14-8fb1-cb50b70f9144.jpg',
    ],
  },
};

const offer: Offer = {
  sku,
  marketplaceId: 'EBAY_US',
  format: 'FIXED_PRICE',
  availableQuantity: 1,
  categoryId: '57929',
  listingPolicies: {
    fulfillmentPolicyId: '318955549021',
    paymentPolicyId: '292747358021',
    returnPolicyId: '318955372021',
  },
  pricingSummary: {
    price: { value: '49.99', currency: 'USD' },
  },
  merchantLocationKey: 'brooklyn-home',
};

const client = new EbayClient({
  clientId: process.env.EBAY_API_CLIENT!,
  clientSecret: process.env.EBAY_API_SECRET!,
  refreshToken: process.env.EBAY_REFRESH_TOKEN!,
  environment: 'production',
});

async function main() {
  console.log('Creating Nike inventory with Style field...');
  await client.createInventoryItem(sku, inventoryItem);
  console.log('✅ Inventory created');
  
  console.log('Creating offer...');
  const { offerId } = await client.createOffer(offer);
  console.log('✅ Offer:', offerId);
  
  console.log('Publishing...');
  const { listingId } = await client.publishOffer(offerId);
  console.log('✅ LIVE:', `https://www.ebay.com/itm/${listingId}`);
}

main().catch(console.error);
