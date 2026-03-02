import { EbayClient } from '../src/lib/ebay-client';
import type { InventoryItem, Offer } from '../src/types/ebay';

const sku = 'tj-tote-green-' + Date.now().toString(36).slice(-4);
const inventoryItem: InventoryItem = {
  availability: {
    shipToLocationAvailability: { quantity: 1 },
  },
  condition: 'NEW',
  product: {
    title: "Trader Joe's Large Canvas Tote Bag Green Cream NEW",
    description: "<h2>Trader Joe's Large Canvas Tote Bag</h2><p>Green and cream canvas with embroidered logo. New with tags.</p>",
    aspects: {
      Brand: ["Trader Joe's"],
      Color: ["Green"],
      Material: ["Canvas"],
    },
    imageUrls: [
      'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/tj-tote-listing/462976dc-15a5-4438-b1ae-20b7a3c12914.jpg',
      'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/tj-tote-listing/a5033c60-36e0-4ee2-847c-1235e834447f.jpg',
      'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/tj-tote-listing/b5d54a7e-489e-4f28-96a4-418749ee839b.jpg',
      'https://pub-58c50c0474be481ab5d4549d286ce250.r2.dev/tj-tote-listing/f03afa3e-0654-4674-b90b-818a3792bc45.jpg',
    ],
  },
};

const offer: Offer = {
  sku,
  marketplaceId: 'EBAY_US',
  format: 'FIXED_PRICE',
  availableQuantity: 1,
  categoryId: '11450',
  listingPolicies: {
    fulfillmentPolicyId: '318955549021',
    paymentPolicyId: '292747358021',
    returnPolicyId: '318955372021',
  },
  pricingSummary: {
    price: { value: '24.99', currency: 'USD' },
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
  console.log('Creating inventory...');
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
