#!/usr/bin/env bun
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  type CallToolRequest,
  type Tool,
} from '@modelcontextprotocol/sdk/types.js';

import { EbayClient } from '../lib/ebay-client';
import { ImageAnalyzer } from '../lib/image-analyzer';
import type { EbayConfig, DraftListing } from '../types/ebay';

// Load environment config
const ENV = (process.env.EBAY_ENV || 'sandbox') as 'sandbox' | 'production';
const config: EbayConfig = {
  clientId: process.env.EBAY_API_CLIENT || '',
  clientSecret: process.env.EBAY_API_SECRET || '',
  refreshToken: process.env.EBAY_REFRESH_TOKEN || process.env.EBAY_OAUTH_APPLICATION_TOKEN || '',
  environment: ENV,
};

// Initialize eBay client
const ebayClient = new EbayClient(config);

// Create MCP server
const server = new Server(
  {
    name: 'ebay-mcp',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Define available tools
const TOOLS: Tool[] = [
  {
    name: 'ebay_create_inventory_item',
    description: 'Create or update an inventory item in eBay. This is the first step before creating an offer.',
    inputSchema: {
      type: 'object',
      properties: {
        sku: { type: 'string', description: 'Unique SKU for this item' },
        title: { type: 'string', description: 'Item title' },
        description: { type: 'string', description: 'Item description' },
        brand: { type: 'string', description: 'Brand name' },
        condition: { type: 'string', description: 'Condition (e.g., NEW, LIKE_NEW, USED_EXCELLENT)' },
        conditionDescription: { type: 'string', description: 'Detailed condition notes' },
        quantity: { type: 'number', description: 'Available quantity' },
        imageUrls: { type: 'array', items: { type: 'string' }, description: 'Array of image URLs' },
        aspects: { type: 'object', description: 'Item specifics as key-value pairs' },
      },
      required: ['sku', 'title', 'description', 'condition', 'quantity'],
    },
  },
  {
    name: 'ebay_create_offer',
    description: 'Create an offer for an inventory item. This creates a draft listing.',
    inputSchema: {
      type: 'object',
      properties: {
        sku: { type: 'string', description: 'SKU of the inventory item' },
        categoryId: { type: 'string', description: 'eBay category ID' },
        price: { type: 'number', description: 'Listing price in USD' },
        quantity: { type: 'number', description: 'Quantity available' },
        listingDescription: { type: 'string', description: 'HTML description for listing' },
      },
      required: ['sku', 'categoryId', 'price', 'quantity', 'listingDescription'],
    },
  },
  {
    name: 'ebay_publish_offer',
    description: 'Publish an offer to make it a live eBay listing',
    inputSchema: {
      type: 'object',
      properties: {
        offerId: { type: 'string', description: 'The offer ID to publish' },
      },
      required: ['offerId'],
    },
  },
  {
    name: 'ebay_search_by_keyword',
    description: 'Search for similar items on eBay by keyword to research pricing',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query' },
        categoryId: { type: 'string', description: 'Optional category ID to filter' },
        limit: { type: 'number', description: 'Max results (default 50)' },
      },
      required: ['query'],
    },
  },
  {
    name: 'ebay_search_by_image',
    description: 'Search for similar items using image recognition',
    inputSchema: {
      type: 'object',
      properties: {
        imagePath: { type: 'string', description: 'Path to image file' },
        categoryId: { type: 'string', description: 'Optional category ID' },
        limit: { type: 'number', description: 'Max results (default 10)' },
      },
      required: ['imagePath'],
    },
  },
  {
    name: 'ebay_get_orders',
    description: 'Get recent orders from eBay',
    inputSchema: {
      type: 'object',
      properties: {
        filter: { type: 'string', description: 'Optional filter (e.g., orderfulfillmentstatus:{NOT_STARTED|IN_PROGRESS})' },
        limit: { type: 'number', description: 'Max results (default 50)' },
      },
    },
  },
  {
    name: 'ebay_get_order',
    description: 'Get details for a specific order',
    inputSchema: {
      type: 'object',
      properties: {
        orderId: { type: 'string', description: 'eBay order ID' },
      },
      required: ['orderId'],
    },
  },
  {
    name: 'ebay_create_shipping_fulfillment',
    description: 'Mark an order as shipped with tracking info',
    inputSchema: {
      type: 'object',
      properties: {
        orderId: { type: 'string', description: 'eBay order ID' },
        lineItemId: { type: 'string', description: 'Line item ID from order' },
        trackingNumber: { type: 'string', description: 'USPS tracking number' },
        carrierCode: { type: 'string', description: 'Shipping carrier (default: USPS)' },
      },
      required: ['orderId', 'lineItemId', 'trackingNumber'],
    },
  },
  {
    name: 'ebay_get_policies',
    description: 'Get seller policies (payment, return, fulfillment) - needed for creating offers',
    inputSchema: {
      type: 'object',
      properties: {
        policyType: {
          type: 'string',
          description: 'Type of policy: fulfillment, payment, or return',
          enum: ['fulfillment', 'payment', 'return']
        },
      },
      required: ['policyType'],
    },
  },
  {
    name: 'ebay_create_fulfillment_policy',
    description: 'Create a new fulfillment policy for shipping and handling settings',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Policy name (max 64 chars, must be unique)' },
        marketplaceId: { type: 'string', description: 'Marketplace ID (e.g., EBAY_US)' },
        categoryTypes: {
          type: 'array',
          description: 'Category types this policy applies to',
          items: { type: 'object' }
        },
        handlingTime: {
          type: 'object',
          description: 'Handling time (e.g., {unit: "DAY", value: 1})'
        },
        shippingOptions: {
          type: 'array',
          description: 'Shipping service options',
          items: { type: 'object' }
        },
      },
      required: ['name', 'marketplaceId', 'categoryTypes'],
    },
  },
  {
    name: 'ebay_create_payment_policy',
    description: 'Create a new payment policy for payment terms and methods',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Policy name (max 64 chars, must be unique)' },
        marketplaceId: { type: 'string', description: 'Marketplace ID (e.g., EBAY_US)' },
        categoryTypes: {
          type: 'array',
          description: 'Category types this policy applies to',
          items: { type: 'object' }
        },
        immediatePay: { type: 'boolean', description: 'Require immediate payment' },
        paymentMethods: {
          type: 'array',
          description: 'Payment methods (only for offline methods)',
          items: { type: 'object' }
        },
      },
      required: ['name', 'marketplaceId', 'categoryTypes'],
    },
  },
  {
    name: 'ebay_create_return_policy',
    description: 'Create a new return policy for buyer return terms',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Policy name (max 64 chars, must be unique)' },
        marketplaceId: { type: 'string', description: 'Marketplace ID (e.g., EBAY_US)' },
        categoryTypes: {
          type: 'array',
          description: 'Category types this policy applies to',
          items: { type: 'object' }
        },
        returnsAccepted: { type: 'boolean', description: 'Whether returns are accepted' },
        returnPeriod: {
          type: 'object',
          description: 'Return period (e.g., {unit: "DAY", value: 30})'
        },
        returnShippingCostPayer: {
          type: 'string',
          description: 'Who pays return shipping: BUYER or SELLER',
          enum: ['BUYER', 'SELLER']
        },
      },
      required: ['name', 'marketplaceId', 'categoryTypes', 'returnsAccepted'],
    },
  },
  {
    name: 'ebay_leave_feedback',
    description: 'Leave feedback for a buyer after transaction completion',
    inputSchema: {
      type: 'object',
      properties: {
        itemId: { type: 'string', description: 'eBay item ID' },
        transactionId: { type: 'string', description: 'Transaction ID' },
        comment: { type: 'string', description: 'Feedback comment' },
        rating: { type: 'string', description: 'Rating: Positive, Neutral, or Negative', enum: ['Positive', 'Neutral', 'Negative'] },
      },
      required: ['itemId', 'transactionId', 'comment', 'rating'],
    },
  },
  {
    name: 'ebay_get_best_offers',
    description: 'Get best offers on a listing. Returns offer details including buyer, price, status, and expiration.',
    inputSchema: {
      type: 'object',
      properties: {
        itemId: { type: 'string', description: 'eBay item/listing ID' },
        status: {
          type: 'string',
          description: 'Filter by status (default: All)',
          enum: ['All', 'Active', 'Countered', 'Accepted', 'Declined', 'Expired', 'Retracted'],
        },
      },
      required: ['itemId'],
    },
  },
  {
    name: 'ebay_respond_to_best_offer',
    description: 'Accept, decline, or counter a buyer Best Offer on a listing.',
    inputSchema: {
      type: 'object',
      properties: {
        itemId: { type: 'string', description: 'eBay item/listing ID' },
        bestOfferId: { type: 'string', description: 'The Best Offer ID to respond to (from ebay_get_best_offers)' },
        action: { type: 'string', description: 'Response action', enum: ['Accept', 'Decline', 'Counter'] },
        counterAmount: { type: 'string', description: 'Counter offer price in USD (required if action is Counter)' },
        sellerMessage: { type: 'string', description: 'Optional message to the buyer' },
      },
      required: ['itemId', 'bestOfferId', 'action'],
    },
  },
  {
    name: 'ebay_get_buyer_info',
    description: 'Get buyer account information for fraud analysis (username, feedback score, account age)',
    inputSchema: {
      type: 'object',
      properties: {
        username: { type: 'string', description: 'eBay username to analyze' },
      },
      required: ['username'],
    },
  },
  {
    name: 'ebay_calculate_fraud_risk',
    description: 'Calculate fraud risk score for a buyer based on account history and patterns',
    inputSchema: {
      type: 'object',
      properties: {
        username: { type: 'string', description: 'eBay username' },
        orderId: { type: 'string', description: 'Optional order ID for additional context' },
      },
      required: ['username'],
    },
  },
  {
    name: 'ebay_create_promotion_campaign',
    description: 'Create a Promoted Listings Standard campaign (cost-per-sale). Listings are only charged when a buyer clicks the ad and purchases within 30 days.',
    inputSchema: {
      type: 'object',
      properties: {
        campaignName: { type: 'string', description: 'Campaign name (max 80 chars, must be unique)' },
        bidPercentage: { type: 'string', description: 'Ad rate percentage (2.0-100.0, single precision e.g. "12.0")' },
        startDate: { type: 'string', description: 'Start date in UTC (yyyy-MM-ddThh:mm:ssZ). Defaults to now.' },
        endDate: { type: 'string', description: 'Optional end date in UTC' },
      },
      required: ['campaignName', 'bidPercentage'],
    },
  },
  {
    name: 'ebay_get_campaigns',
    description: 'Get Promoted Listings campaigns. Can filter by status (RUNNING, PAUSED, ENDED).',
    inputSchema: {
      type: 'object',
      properties: {
        status: { type: 'string', description: 'Filter by status: RUNNING, PAUSED, or ENDED' },
        limit: { type: 'number', description: 'Max results (default 10)' },
      },
    },
  },
  {
    name: 'ebay_add_listings_to_campaign',
    description: 'Add listings to an existing Promoted Listings campaign with individual bid rates.',
    inputSchema: {
      type: 'object',
      properties: {
        campaignId: { type: 'string', description: 'Campaign ID' },
        listings: {
          type: 'array',
          description: 'Array of {listingId, bidPercentage} objects',
          items: {
            type: 'object',
            properties: {
              listingId: { type: 'string' },
              bidPercentage: { type: 'string', description: 'Ad rate (2.0-100.0)' },
            },
            required: ['listingId', 'bidPercentage'],
          },
        },
      },
      required: ['campaignId', 'listings'],
    },
  },
  {
    name: 'ebay_get_ad_recommendations',
    description: 'Get eBay suggested bid rates for listings. Returns ITEM-level and TRENDING-level recommendations.',
    inputSchema: {
      type: 'object',
      properties: {
        listingIds: {
          type: 'array',
          description: 'Array of listing IDs to get recommendations for',
          items: { type: 'string' },
        },
      },
      required: ['listingIds'],
    },
  },
  {
    name: 'ebay_pause_campaign',
    description: 'Pause a running Promoted Listings campaign.',
    inputSchema: {
      type: 'object',
      properties: {
        campaignId: { type: 'string', description: 'Campaign ID to pause' },
      },
      required: ['campaignId'],
    },
  },
  {
    name: 'ebay_resume_campaign',
    description: 'Resume a paused Promoted Listings campaign.',
    inputSchema: {
      type: 'object',
      properties: {
        campaignId: { type: 'string', description: 'Campaign ID to resume' },
      },
      required: ['campaignId'],
    },
  },
  {
    name: 'ebay_end_campaign',
    description: 'Permanently end a Promoted Listings campaign. This cannot be undone.',
    inputSchema: {
      type: 'object',
      properties: {
        campaignId: { type: 'string', description: 'Campaign ID to end' },
      },
      required: ['campaignId'],
    },
  },
];

// Register tool list handler
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: TOOLS,
}));

// Register tool execution handler
server.setRequestHandler(CallToolRequestSchema, async (request: CallToolRequest) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'ebay_create_inventory_item': {
        const { sku, title, description, brand, condition, conditionDescription, quantity, imageUrls, aspects } = args as any;

        await ebayClient.createInventoryItem(sku, {
          sku,
          product: {
            title,
            description,
            brand,
            aspects: aspects || {},
            imageUrls: imageUrls || [],
          },
          condition,
          conditionDescription,
          availability: {
            shipToLocationAvailability: {
              quantity: quantity || 1,
            },
          },
        });

        return {
          content: [
            {
              type: 'text',
              text: `✅ Inventory item created: ${sku}`,
            },
          ],
        };
      }

      case 'ebay_create_offer': {
        const { sku, categoryId, price, quantity, listingDescription } = args as any;

        // Get policies first
        const fulfillmentPolicies = await ebayClient.getFulfillmentPolicies();
        const paymentPolicies = await ebayClient.getPaymentPolicies();
        const returnPolicies = await ebayClient.getReturnPolicies();

        // Use first available policy of each type
        const fulfillmentPolicyId = fulfillmentPolicies.fulfillmentPolicies?.[0]?.fulfillmentPolicyId;
        const paymentPolicyId = paymentPolicies.paymentPolicies?.[0]?.paymentPolicyId;
        const returnPolicyId = returnPolicies.returnPolicies?.[0]?.returnPolicyId;

        if (!fulfillmentPolicyId || !paymentPolicyId || !returnPolicyId) {
          throw new Error('Missing required seller policies. Please set up policies in eBay Seller Hub first.');
        }

        const result = await ebayClient.createOffer({
          sku,
          marketplaceId: 'EBAY_US',
          format: 'FIXED_PRICE',
          availableQuantity: quantity,
          categoryId,
          listingDescription,
          listingPolicies: {
            fulfillmentPolicyId,
            paymentPolicyId,
            returnPolicyId,
          },
          pricingSummary: {
            price: {
              value: price.toString(),
              currency: 'USD',
            },
          },
        });

        return {
          content: [
            {
              type: 'text',
              text: `✅ Offer created: ${result.offerId}\n\nThis is a DRAFT listing. Use ebay_publish_offer to make it live.`,
            },
          ],
        };
      }

      case 'ebay_publish_offer': {
        const { offerId } = args as any;
        const result = await ebayClient.publishOffer(offerId);

        return {
          content: [
            {
              type: 'text',
              text: `🎉 Listing published!\n\nListing ID: ${result.listingId}\nOffer ID: ${offerId}`,
            },
          ],
        };
      }

      case 'ebay_search_by_keyword': {
        const { query, categoryId, limit } = args as any;
        const results = await ebayClient.searchByKeyword(query, categoryId, undefined, limit);

        const priceRange = {
          low: Math.min(...results.itemSummaries.map(i => parseFloat(i.price.value))),
          high: Math.max(...results.itemSummaries.map(i => parseFloat(i.price.value))),
          average: results.itemSummaries.reduce((sum, i) => sum + parseFloat(i.price.value), 0) / results.itemSummaries.length,
        };

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                total: results.total,
                priceRange,
                items: results.itemSummaries.slice(0, 10).map(item => ({
                  title: item.title,
                  price: item.price.value,
                  condition: item.condition,
                  url: item.itemWebUrl,
                })),
              }, null, 2),
            },
          ],
        };
      }

      case 'ebay_search_by_image': {
        const { imagePath, categoryId, limit } = args as any;
        const imageBase64 = await ImageAnalyzer.imageToBase64(imagePath);
        const results = await ebayClient.searchByImage(imageBase64, categoryId, limit);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                total: results.total,
                items: results.itemSummaries.map(item => ({
                  title: item.title,
                  price: item.price.value,
                  condition: item.condition,
                  url: item.itemWebUrl,
                })),
              }, null, 2),
            },
          ],
        };
      }

      case 'ebay_get_orders': {
        const { filter, limit } = args as any;
        const orders = await ebayClient.getOrders(filter, limit);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(orders, null, 2),
            },
          ],
        };
      }

      case 'ebay_get_order': {
        const { orderId } = args as any;
        const order = await ebayClient.getOrder(orderId);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(order, null, 2),
            },
          ],
        };
      }

      case 'ebay_create_shipping_fulfillment': {
        const { orderId, lineItemId, trackingNumber, carrierCode } = args as any;

        const result = await ebayClient.createShippingFulfillment(orderId, {
          orderId,
          lineItems: [{ lineItemId, quantity: 1 }],
          shippingCarrierCode: carrierCode || 'USPS',
          trackingNumber,
        });

        return {
          content: [
            {
              type: 'text',
              text: `✅ Shipping fulfillment created\n\nTracking: ${trackingNumber}\nCarrier: ${carrierCode || 'USPS'}`,
            },
          ],
        };
      }

      case 'ebay_get_policies': {
        const { policyType } = args as any;

        let policies;
        switch (policyType) {
          case 'fulfillment':
            policies = await ebayClient.getFulfillmentPolicies();
            break;
          case 'payment':
            policies = await ebayClient.getPaymentPolicies();
            break;
          case 'return':
            policies = await ebayClient.getReturnPolicies();
            break;
          default:
            throw new Error(`Unknown policy type: ${policyType}`);
        }

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(policies, null, 2),
            },
          ],
        };
      }

      case 'ebay_create_fulfillment_policy': {
        const policyData = args as any;
        const result = await ebayClient.createFulfillmentPolicy(policyData);

        return {
          content: [
            {
              type: 'text',
              text: `✅ Fulfillment policy created successfully!\n\nPolicy ID: ${result.fulfillmentPolicyId}\n\n${JSON.stringify(result, null, 2)}`,
            },
          ],
        };
      }

      case 'ebay_create_payment_policy': {
        const policyData = args as any;
        const result = await ebayClient.createPaymentPolicy(policyData);

        return {
          content: [
            {
              type: 'text',
              text: `✅ Payment policy created successfully!\n\nPolicy ID: ${result.paymentPolicyId}\n\n${JSON.stringify(result, null, 2)}`,
            },
          ],
        };
      }

      case 'ebay_create_return_policy': {
        const policyData = args as any;
        const result = await ebayClient.createReturnPolicy(policyData);

        return {
          content: [
            {
              type: 'text',
              text: `✅ Return policy created successfully!\n\nPolicy ID: ${result.returnPolicyId}\n\n${JSON.stringify(result, null, 2)}`,
            },
          ],
        };
      }

      case 'ebay_leave_feedback': {
        const { itemId, transactionId, comment, rating } = args as any;

        await ebayClient.leaveFeedback(itemId, transactionId, comment, rating);

        return {
          content: [
            {
              type: 'text',
              text: `✅ Feedback left: ${rating}\n\n"${comment}"`,
            },
          ],
        };
      }

      case 'ebay_get_best_offers': {
        const { itemId, status } = args as any;
        const offers = await ebayClient.getBestOffers(itemId, status);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                itemId,
                totalOffers: offers.length,
                offers,
              }, null, 2),
            },
          ],
        };
      }

      case 'ebay_respond_to_best_offer': {
        const { itemId, bestOfferId, action, counterAmount, sellerMessage } = args as any;

        if (action === 'Counter' && !counterAmount) {
          throw new Error('counterAmount is required when action is Counter');
        }

        await ebayClient.respondToBestOffer(itemId, bestOfferId, action, counterAmount, sellerMessage);

        const actionMessages: Record<string, string> = {
          Accept: `Accepted best offer ${bestOfferId}`,
          Decline: `Declined best offer ${bestOfferId}`,
          Counter: `Countered best offer ${bestOfferId} with $${counterAmount}`,
        };

        return {
          content: [
            {
              type: 'text',
              text: `${actionMessages[action]}${sellerMessage ? `\nMessage: "${sellerMessage}"` : ''}`,
            },
          ],
        };
      }

      case 'ebay_get_buyer_info': {
        const { username } = args as any;

        // Note: eBay doesn't have a direct public API to get buyer info
        // This would typically require using eBay's member search or
        // extracting info from orders where they've purchased

        // For now, return a structured format that Claude can populate
        // from order data or other available sources

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                username,
                note: 'Buyer information must be extracted from order data or transaction history',
                suggestion: 'Use ebay_get_order with an order ID to see buyer details',
                fields_to_analyze: [
                  'feedback_score',
                  'feedback_percentage',
                  'account_age_days',
                  'shipping_address_country',
                  'recent_negative_feedback',
                  'unpaid_item_strikes'
                ]
              }, null, 2),
            },
          ],
        };
      }

      case 'ebay_calculate_fraud_risk': {
        const { username, orderId } = args as any;

        // Get order details if orderId provided
        let buyerData: any = null;
        if (orderId) {
          try {
            const order = await ebayClient.getOrder(orderId);
            buyerData = order.buyer;
          } catch (error) {
            // Order not found, continue with username only
          }
        }

        // Calculate risk score based on available data
        // This is a scoring algorithm Claude can use
        const riskFactors = {
          account_age_weight: 30,
          feedback_score_weight: 25,
          feedback_percentage_weight: 20,
          recent_negative_weight: 15,
          geographic_weight: 10,
        };

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                username,
                orderId,
                buyerData,
                riskFactors,
                instructions: [
                  '1. Extract buyer info from order or transaction',
                  '2. Calculate risk score using weighted factors',
                  '3. Account age < 30 days: add 20-30 points',
                  '4. Feedback < 5: add 15-25 points',
                  '5. Feedback % < 95%: add 10-20 points',
                  '6. Recent negatives: add 10-15 points',
                  '7. International high-risk: add 5-10 points',
                  '8. Total score 0-100, higher = more risk',
                ],
                risk_levels: {
                  '0-25': 'Low Risk - Proceed',
                  '26-50': 'Medium Risk - Caution',
                  '51-75': 'High Risk - Require Payment',
                  '76-100': 'Critical Risk - Cancel/Block',
                },
              }, null, 2),
            },
          ],
        };
      }

      case 'ebay_create_promotion_campaign': {
        const { campaignName, bidPercentage, startDate, endDate } = args as any;
        const result = await ebayClient.createCampaign({
          marketplaceId: 'EBAY_US',
          campaignName,
          startDate: startDate || new Date().toISOString().replace(/\.\d+Z$/, 'Z'),
          endDate,
          fundingStrategy: {
            fundingModel: 'COST_PER_SALE',
            bidPercentage,
          },
        });
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }

      case 'ebay_get_campaigns': {
        const { status, limit } = args as any;
        const result = await ebayClient.getCampaigns(status, limit);
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }

      case 'ebay_add_listings_to_campaign': {
        const { campaignId, listings } = args as any;
        const result = await ebayClient.bulkCreateAds(campaignId, listings);
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }

      case 'ebay_get_ad_recommendations': {
        const { listingIds } = args as any;
        const result = await ebayClient.getAdRecommendations(listingIds);
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }

      case 'ebay_pause_campaign': {
        const { campaignId } = args as any;
        await ebayClient.pauseCampaign(campaignId);
        return {
          content: [{ type: 'text', text: `Campaign ${campaignId} paused.` }],
        };
      }

      case 'ebay_resume_campaign': {
        const { campaignId } = args as any;
        await ebayClient.resumeCampaign(campaignId);
        return {
          content: [{ type: 'text', text: `Campaign ${campaignId} resumed.` }],
        };
      }

      case 'ebay_end_campaign': {
        const { campaignId } = args as any;
        await ebayClient.endCampaign(campaignId);
        return {
          content: [{ type: 'text', text: `Campaign ${campaignId} ended permanently.` }],
        };
      }

      default:
        return {
          content: [
            {
              type: 'text',
              text: `Unknown tool: ${name}`,
            },
          ],
          isError: true,
        };
    }
  } catch (error: any) {
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${error.message}`,
        },
      ],
      isError: true,
    };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('eBay MCP server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});
