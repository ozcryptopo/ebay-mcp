// eBay API Types

export interface EbayConfig {
  clientId: string;
  clientSecret: string;
  refreshToken?: string;
  environment: 'sandbox' | 'production';
}

export interface EbayTokens {
  accessToken: string;
  expiresAt: number;
  environment: string;
}

export interface OAuthTokenResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
  refresh_token?: string;
}

// Inventory API Types
export interface InventoryItem {
  sku: string;
  product: {
    title: string;
    description: string;
    aspects: Record<string, string[]>;
    brand?: string;
    mpn?: string;
    upc?: string[];
    ean?: string[];
    imageUrls: string[];
  };
  condition: string;
  conditionDescription?: string;
  availability: {
    shipToLocationAvailability: {
      quantity: number;
    };
  };
  packageWeightAndSize?: {
    dimensions: {
      height: number;
      length: number;
      width: number;
      unit: 'INCH' | 'CENTIMETER';
    };
    weight: {
      value: number;
      unit: 'POUND' | 'KILOGRAM' | 'OUNCE' | 'GRAM';
    };
  };
}

export interface Offer {
  sku: string;
  marketplaceId: string;
  format: 'FIXED_PRICE' | 'AUCTION';
  availableQuantity: number;
  categoryId: string;
  listingDescription: string;
  listingPolicies: {
    paymentPolicyId: string;
    returnPolicyId: string;
    fulfillmentPolicyId: string;
  };
  pricingSummary: {
    price: {
      value: string;
      currency: string;
    };
    pricingVisibility?: 'NONE' | 'PRE_CHECKOUT' | 'DURING_CHECKOUT';
  };
  quantityLimitPerBuyer?: number;
  merchantLocationKey?: string;
}

export interface PublishOfferRequest {
  offerId: string;
}

// Browse API Types
export interface SearchByImageRequest {
  image: string; // Base64 encoded
  category?: string;
  limit?: number;
}

export interface ItemSummary {
  itemId: string;
  title: string;
  price: {
    value: string;
    currency: string;
  };
  condition: string;
  image?: {
    imageUrl: string;
  };
  itemWebUrl: string;
  seller?: {
    username: string;
    feedbackPercentage: string;
  };
}

export interface SearchResponse {
  itemSummaries: ItemSummary[];
  total: number;
  limit: number;
  offset: number;
}

// Fulfillment API Types
export interface ShippingFulfillment {
  orderId: string;
  lineItems: Array<{
    lineItemId: string;
    quantity: number;
  }>;
  shippingCarrierCode: string;
  trackingNumber: string;
}

// Image Analysis Types
export interface ItemAnalysis {
  brand?: string;
  model?: string;
  category?: string;
  color?: string;
  size?: string;
  condition: string;
  conditionDetails: string;
  flaws: string[];
  measurements?: {
    [key: string]: string;
  };
  suggestedTitle: string;
  suggestedDescription: string;
  keywords: string[];
  aspects: Record<string, string[]>;
}

// Pricing Research Types
export interface PricingData {
  similarListings: ItemSummary[];
  priceRange: {
    low: number;
    high: number;
    average: number;
  };
  suggestedStartPrice: number;
  suggestedBuyItNow?: number;
}

// Draft Listing Types
export interface DraftListing {
  sku: string;
  title: string;
  description: string;
  categoryId: string;
  brand?: string;
  condition: string;
  conditionDescription: string;
  price: number;
  quantity: number;
  images: string[];
  aspects: Record<string, string[]>;
  weight?: {
    value: number;
    unit: string;
  };
  dimensions?: {
    height: number;
    length: number;
    width: number;
    unit: string;
  };
  shippingService: string;
}
