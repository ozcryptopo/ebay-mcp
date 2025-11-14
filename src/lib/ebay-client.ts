import type {
  EbayConfig,
  InventoryItem,
  Offer,
  SearchResponse,
  ShippingFulfillment,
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
  // Feedback API
  // ===================

  /**
   * Leave feedback for buyer
   */
  async leaveFeedback(
    itemId: string,
    transactionId: string,
    commentText: string,
    commentType: 'Positive' | 'Neutral' | 'Negative'
  ): Promise<any> {
    return this.request('/sell/feedback/v1/feedback', {
      method: 'POST',
      body: JSON.stringify({
        itemId,
        transactionId,
        commentText,
        commentType,
      }),
    });
  }
}
