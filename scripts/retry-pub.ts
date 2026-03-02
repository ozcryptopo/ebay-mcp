
import { EbayClient } from '../src/lib/ebay-client';
const client = new EbayClient({ clientId: process.env.EBAY_API_CLIENT!, clientSecret: process.env.EBAY_API_SECRET!, refreshToken: process.env.EBAY_REFRESH_TOKEN!, environment: 'production' });
const { listingId } = await client.publishOffer('124560753011');
console.log('✅ Published:', `https://www.ebay.com/itm/${listingId}`);

