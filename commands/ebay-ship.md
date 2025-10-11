---
description: Mark order as shipped with tracking
argument-hint: [order_id]
---

# Ship eBay Order

Mark an order as shipped and provide tracking information.

## Task

1. Get the order ID from `$1` or ask the user

2. Use eBay MCP tool `ebay_get_order` to fetch order details

3. Display order information:
   - Order ID
   - Buyer username
   - Item(s) sold
   - Shipping address
   - Amount paid

4. Ask user for tracking information:
   - "Please provide the USPS tracking number:"
   - Confirm shipping carrier (default: USPS)

5. Use eBay MCP tool `ebay_create_shipping_fulfillment` with:
   - Order ID
   - Line item ID (from order details)
   - Tracking number
   - Carrier code (USPS)

6. Confirm completion:
   - "✅ Order marked as shipped"
   - "Tracking number uploaded to eBay"
   - "Buyer will receive tracking notification"

7. Remind user:
   - "Don't forget to leave feedback after delivery!"
   - Use `/ebay-feedback` after buyer receives item
