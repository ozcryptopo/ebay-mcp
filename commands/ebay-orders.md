---
description: Check recent eBay orders and fulfillment status
---

# Check eBay Orders

View recent orders and their fulfillment status.

## Task

1. Use eBay MCP tool `ebay_get_orders` to fetch recent orders

2. Display orders in a clean format:
   - Order ID
   - Date
   - Buyer
   - Item(s) sold
   - Total amount
   - Fulfillment status (Not Started, In Progress, Fulfilled)
   - Payment status

3. Highlight orders that need attention:
   - ⚠️ Orders awaiting shipment
   - 📦 Orders ready to ship
   - ✅ Orders already shipped

4. Ask user if they want to:
   - Ship an order (`/ebay-ship`)
   - View details of a specific order
   - Leave feedback for completed orders

Filter option: To see only unfulfilled orders, use filter "orderfulfillmentstatus:{NOT_STARTED|IN_PROGRESS}"
