import type {
  EbayConfig,
  InventoryItem,
  Offer,
  SearchResponse,
  ShippingFulfillment,
  AdCampaign,
  BulkCreateAdRequest,
  BulkAdResponse,
  AdRecommendation,
} from '../types/ebay';
import { TokenManager } from './token-manager';

export class EbayClient {
  private tokenManager: TokenManager;
  private baseUrl: string;

  constructor(config: EbayConfig) {
    this.tokenManager = new TokenManager(config);
    this.baseUrl =
      config.environment === 'production'
        ? 'https://api.ebay.com'
        : 'https://api.sandbox.ebay.com';
  }

  /**
   * Make authenticated request to eBay API
   */
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const accessToken = await this.tokenManager.getAccessToken();

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'Content-Language': 'en-US',
        Accept: 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`eBay API error (${response.status}): ${error}`);
    }

    // Some endpoints return 204 No Content
    if (response.status === 204) {
      return {} as T;
    }

    return response.json();
  }

  // ===================
  // Inventory API
  // ===================

  /**
   * Create or replace an inventory item
   */
  async createInventoryItem(sku: string, item: InventoryItem): Promise<void> {
    await this.request(`/sell/inventory/v1/inventory_item/${sku}`, {
      method: 'PUT',
      body: JSON.stringify(item),
    });
  }

  /**
   * Get an inventory item by SKU
   */
  async getInventoryItem(sku: string): Promise<InventoryItem> {
    return this.request(`/sell/inventory/v1/inventory_item/${sku}`);
  }

  /**
   * Delete an inventory item
   */
  async deleteInventoryItem(sku: string): Promise<void> {
    await this.request(`/sell/inventory/v1/inventory_item/${sku}`, {
      method: 'DELETE',
    });
  }

  /**
   * Create an offer for an inventory item
   */
  async createOffer(offer: Offer): Promise<{ offerId: string }> {
    return this.request('/sell/inventory/v1/offer', {
      method: 'POST',
      body: JSON.stringify(offer),
    });
  }

  /**
   * Update an existing offer
   */
  async updateOffer(offerId: string, offer: Offer): Promise<void> {
    return this.request(`/sell/inventory/v1/offer/${offerId}`, {
      method: 'PUT',
      body: JSON.stringify(offer),
    });
  }

  /**
   * Publish an offer to create a live listing
   */
  async publishOffer(offerId: string): Promise<{ listingId: string }> {
    return this.request(`/sell/inventory/v1/offer/${offerId}/publish`, {
      method: 'POST',
    });
  }

  /**
   * Withdraw (end) an offer/listing
   */
  async withdrawOffer(offerId: string): Promise<void> {
    await this.request(`/sell/inventory/v1/offer/${offerId}/withdraw`, {
      method: 'POST',
    });
  }

  /**
   * Get a single offer by ID
   */
  async getOffer(offerId: string): Promise<Offer> {
    return this.request(`/sell/inventory/v1/offer/${offerId}`);
  }

  /**
   * Get all offers
   */
  async getOffers(limit = 25, offset = 0): Promise<{ offers: Offer[]; total: number }> {
    return this.request(`/sell/inventory/v1/offer?limit=${limit}&offset=${offset}`);
  }

  // ===================
  // Browse API
  // ===================

  /**
   * Search for items by image
   */
  async searchByImage(imageBase64: string, categoryId?: string, limit = 10): Promise<SearchResponse> {
    const body: any = {
      image: imageBase64,
    };

    if (categoryId) {
      body.category_ids = categoryId;
    }

    return this.request(`/buy/browse/v1/item_summary/search_by_image?limit=${limit}`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  /**
   * Search for items by keyword
   */
  async searchByKeyword(
    query: string,
    categoryId?: string,
    filter?: string,
    limit = 50
  ): Promise<SearchResponse> {
    const params = new URLSearchParams({
      q: query,
      limit: limit.toString(),
    });

    if (categoryId) {
      params.set('category_ids', categoryId);
    }

    if (filter) {
      params.set('filter', filter);
    }

    return this.request(`/buy/browse/v1/item_summary/search?${params.toString()}`);
  }

  /**
   * Get item details
   */
  async getItem(itemId: string): Promise<any> {
    return this.request(`/buy/browse/v1/item/${itemId}`);
  }

  // ===================
  // Fulfillment API
  // ===================

  /**
   * Get orders
   */
  async getOrders(filter?: string, limit = 50): Promise<any> {
    const params = new URLSearchParams({ limit: limit.toString() });
    if (filter) {
      params.set('filter', filter);
    }
    return this.request(`/sell/fulfillment/v1/order?${params.toString()}`);
  }

  /**
   * Get a specific order
   */
  async getOrder(orderId: string): Promise<any> {
    return this.request(`/sell/fulfillment/v1/order/${orderId}`);
  }

  /**
   * Create shipping fulfillment (mark as shipped)
   */
  async createShippingFulfillment(
    orderId: string,
    fulfillment: ShippingFulfillment
  ): Promise<any> {
    return this.request(`/sell/fulfillment/v1/order/${orderId}/shipping_fulfillment`, {
      method: 'POST',
      body: JSON.stringify(fulfillment),
    });
  }

  /**
   * Get shipping label (purchase label through eBay)
   */
  async getShippingQuote(orderId: string, lineItemId: string): Promise<any> {
    return this.request(
      `/sell/fulfillment/v1/order/${orderId}/shipping_quote?lineItemId=${lineItemId}`
    );
  }

  // ===================
  // Seller Policies API
  // ===================

  /**
   * Get fulfillment policies
   */
  async getFulfillmentPolicies(marketplaceId: string = 'EBAY_US'): Promise<any> {
    return this.request(`/sell/account/v1/fulfillment_policy?marketplace_id=${marketplaceId}`);
  }

  /**
   * Get payment policies
   */
  async getPaymentPolicies(marketplaceId: string = 'EBAY_US'): Promise<any> {
    return this.request(`/sell/account/v1/payment_policy?marketplace_id=${marketplaceId}`);
  }

  /**
   * Get return policies
   */
  async getReturnPolicies(marketplaceId: string = 'EBAY_US'): Promise<any> {
    return this.request(`/sell/account/v1/return_policy?marketplace_id=${marketplaceId}`);
  }

  /**
   * Create fulfillment policy
   */
  async createFulfillmentPolicy(policyData: any): Promise<any> {
    return this.request('/sell/account/v1/fulfillment_policy', {
      method: 'POST',
      body: JSON.stringify(policyData),
    });
  }

  /**
   * Create payment policy
   */
  async createPaymentPolicy(policyData: any): Promise<any> {
    return this.request('/sell/account/v1/payment_policy', {
      method: 'POST',
      body: JSON.stringify(policyData),
    });
  }

  /**
   * Create return policy
   */
  async createReturnPolicy(policyData: any): Promise<any> {
    return this.request('/sell/account/v1/return_policy', {
      method: 'POST',
      body: JSON.stringify(policyData),
    });
  }

  // ===================
  // Marketing API (Promoted Listings)
  // ===================

  /**
   * Create a Promoted Listings Standard (CPS) campaign.
   * Returns the campaignId from the Location header.
   */
  async createCampaign(campaign: AdCampaign): Promise<{ campaignId: string }> {
    const accessToken = await this.tokenManager.getAccessToken();
    const response = await fetch(`${this.baseUrl}/sell/marketing/v1/ad_campaign`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(campaign),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`eBay Marketing API error (${response.status}): ${error}`);
    }

    const location = response.headers.get('location') || '';
    const campaignId = location.split('/').pop() || '';
    return { campaignId };
  }

  /**
   * Get campaigns with optional filters
   */
  async getCampaigns(status?: string, limit = 10): Promise<{ campaigns: AdCampaign[]; total: number }> {
    const params = new URLSearchParams({ limit: limit.toString() });
    if (status) params.set('campaign_status', status);
    return this.request(`/sell/marketing/v1/ad_campaign?${params.toString()}`);
  }

  /**
   * Get a single campaign by ID
   */
  async getCampaign(campaignId: string): Promise<AdCampaign> {
    return this.request(`/sell/marketing/v1/ad_campaign/${campaignId}`);
  }

  /**
   * Add listings to a campaign with individual bid rates
   */
  async bulkCreateAds(campaignId: string, ads: BulkCreateAdRequest[]): Promise<BulkAdResponse> {
    return this.request(`/sell/marketing/v1/ad_campaign/${campaignId}/bulk_create_ads_by_listing_id`, {
      method: 'POST',
      body: JSON.stringify({ requests: ads }),
    });
  }

  /**
   * Update bid rates for listings in a campaign
   */
  async bulkUpdateAdBids(campaignId: string, ads: BulkCreateAdRequest[]): Promise<BulkAdResponse> {
    return this.request(`/sell/marketing/v1/ad_campaign/${campaignId}/bulk_update_ads_bid_by_listing_id`, {
      method: 'POST',
      body: JSON.stringify({ requests: ads }),
    });
  }

  /**
   * Pause a campaign
   */
  async pauseCampaign(campaignId: string): Promise<void> {
    await this.request(`/sell/marketing/v1/ad_campaign/${campaignId}/pause`, {
      method: 'POST',
    });
  }

  /**
   * Resume a paused campaign
   */
  async resumeCampaign(campaignId: string): Promise<void> {
    await this.request(`/sell/marketing/v1/ad_campaign/${campaignId}/resume`, {
      method: 'POST',
    });
  }

  /**
   * End a campaign permanently
   */
  async endCampaign(campaignId: string): Promise<void> {
    await this.request(`/sell/marketing/v1/ad_campaign/${campaignId}/end`, {
      method: 'POST',
    });
  }

  /**
   * Get suggested bid rates for listings (Recommendation API)
   */
  async getAdRecommendations(listingIds: string[]): Promise<{ recommendations: AdRecommendation[] }> {
    const accessToken = await this.tokenManager.getAccessToken();
    const response = await fetch(
      `${this.baseUrl}/sell/recommendation/v1/find?filter=recommendationTypes:{AD}&limit=${listingIds.length}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-EBAY-C-MARKETPLACE-ID': 'EBAY_US',
        },
        body: JSON.stringify({ listingIds }),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`eBay Recommendation API error (${response.status}): ${error}`);
    }

    return response.json() as Promise<{ recommendations: AdRecommendation[] }>;
  }

  // ===================
  // Feedback API
  // ===================

  /**
   * Leave feedback for buyer using eBay Trading API (XML).
   * The REST API does not have a feedback endpoint, so we use the legacy
   * Trading API with an OAuth token via X-EBAY-API-IAF-TOKEN.
   */
  async leaveFeedback(
    itemId: string,
    transactionId: string,
    commentText: string,
    commentType: 'Positive' | 'Neutral' | 'Negative',
    targetUser?: string
  ): Promise<string> {
    const accessToken = await this.tokenManager.getAccessToken();
    const tradingUrl = this.getTradingUrl();

    const xmlBody = `<?xml version="1.0" encoding="utf-8"?>
<LeaveFeedbackRequest xmlns="urn:ebay:apis:eBLBaseComponents">
  <ItemID>${itemId}</ItemID>
  <TransactionID>${transactionId}</TransactionID>
  <CommentText>${this.escapeXml(commentText)}</CommentText>
  <CommentType>${commentType}</CommentType>${targetUser ? `\n  <TargetUser>${this.escapeXml(targetUser)}</TargetUser>` : ''}
</LeaveFeedbackRequest>`;

    const response = await fetch(tradingUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml',
        'X-EBAY-API-CALL-NAME': 'LeaveFeedback',
        'X-EBAY-API-SITEID': '0',
        'X-EBAY-API-COMPATIBILITY-LEVEL': '1271',
        'X-EBAY-API-IAF-TOKEN': accessToken,
      },
      body: xmlBody,
    });

    const responseText = await response.text();
    this.checkTradingApiError(responseText);
    return responseText;
  }

  // ===================
  // Best Offer (Trading API)
  // ===================

  /**
   * Get best offers on a listing using Trading API (XML).
   * Status filter: All, Active, Countered, Accepted, Declined, Expired, Retracted, PendingBuyerPayment, PendingBuyerConfirmation
   */
  async getBestOffers(
    itemId: string,
    status: string = 'All'
  ): Promise<any[]> {
    const accessToken = await this.tokenManager.getAccessToken();
    const tradingUrl = this.getTradingUrl();

    const xmlBody = `<?xml version="1.0" encoding="utf-8"?>
<GetBestOffersRequest xmlns="urn:ebay:apis:eBLBaseComponents">
  <ItemID>${itemId}</ItemID>
  <BestOfferStatus>${status}</BestOfferStatus>
</GetBestOffersRequest>`;

    const response = await fetch(tradingUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml',
        'X-EBAY-API-CALL-NAME': 'GetBestOffers',
        'X-EBAY-API-SITEID': '0',
        'X-EBAY-API-COMPATIBILITY-LEVEL': '1271',
        'X-EBAY-API-IAF-TOKEN': accessToken,
      },
      body: xmlBody,
    });

    const responseText = await response.text();
    this.checkTradingApiError(responseText);

    // Parse offers from XML
    const offers: any[] = [];
    const offerMatches = responseText.match(/<BestOffer>[\s\S]*?<\/BestOffer>/g) || [];

    for (const offerXml of offerMatches) {
      offers.push({
        bestOfferId: offerXml.match(/<BestOfferID>(.*?)<\/BestOfferID>/)?.[1],
        status: offerXml.match(/<Status>(.*?)<\/Status>/)?.[1],
        price: offerXml.match(/<Price[^>]*>(.*?)<\/Price>/)?.[1],
        currency: offerXml.match(/<Price[^>]*currencyID="(.*?)"/)?.[1] || 'USD',
        quantity: offerXml.match(/<Quantity>(.*?)<\/Quantity>/)?.[1],
        buyerMessage: offerXml.match(/<BuyerMessage>(.*?)<\/BuyerMessage>/)?.[1],
        expirationTime: offerXml.match(/<ExpirationTime>(.*?)<\/ExpirationTime>/)?.[1],
        buyerUserId: offerXml.match(/<UserID>(.*?)<\/UserID>/)?.[1],
      });
    }

    return offers;
  }

  /**
   * Respond to a best offer: Accept, Decline, or Counter.
   * For counter offers, provide counterAmount.
   * Optional sellerMessage for all response types.
   */
  async respondToBestOffer(
    itemId: string,
    bestOfferId: string,
    action: 'Accept' | 'Decline' | 'Counter',
    counterAmount?: string,
    sellerMessage?: string
  ): Promise<string> {
    const accessToken = await this.tokenManager.getAccessToken();
    const tradingUrl = this.getTradingUrl();

    let counterBlock = '';
    if (action === 'Counter' && counterAmount) {
      counterBlock = `\n  <CounterOfferPrice currencyID="USD">${counterAmount}</CounterOfferPrice>
  <CounterOfferQuantity>1</CounterOfferQuantity>`;
    }

    const messageBlock = sellerMessage
      ? `\n  <SellerResponse>${this.escapeXml(sellerMessage)}</SellerResponse>`
      : '';

    const xmlBody = `<?xml version="1.0" encoding="utf-8"?>
<RespondToBestOfferRequest xmlns="urn:ebay:apis:eBLBaseComponents">
  <ItemID>${itemId}</ItemID>
  <BestOfferID>${bestOfferId}</BestOfferID>
  <Action>${action}</Action>${counterBlock}${messageBlock}
</RespondToBestOfferRequest>`;

    const response = await fetch(tradingUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml',
        'X-EBAY-API-CALL-NAME': 'RespondToBestOffer',
        'X-EBAY-API-SITEID': '0',
        'X-EBAY-API-COMPATIBILITY-LEVEL': '1271',
        'X-EBAY-API-IAF-TOKEN': accessToken,
      },
      body: xmlBody,
    });

    const responseText = await response.text();
    this.checkTradingApiError(responseText);
    return responseText;
  }

  /**
   * Get the Trading API URL based on environment
   */
  private getTradingUrl(): string {
    return this.baseUrl === 'https://api.ebay.com'
      ? 'https://api.ebay.com/ws/api.dll'
      : 'https://api.sandbox.ebay.com/ws/api.dll';
  }

  /**
   * Check Trading API XML response for errors
   */
  private checkTradingApiError(responseText: string): void {
    const ackMatch = responseText.match(/<Ack>(.*?)<\/Ack>/);
    const ack = ackMatch?.[1];
    if (ack === 'Failure') {
      const errorMsg =
        responseText.match(/<ShortMessage>(.*?)<\/ShortMessage>/)?.[1] ||
        responseText.match(/<LongMessage>(.*?)<\/LongMessage>/)?.[1] ||
        'Unknown Trading API error';
      throw new Error(`eBay Trading API error: ${errorMsg}`);
    }
  }

  /**
   * Escape special characters for XML
   */
  private escapeXml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
}
