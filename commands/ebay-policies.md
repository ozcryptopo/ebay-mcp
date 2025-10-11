---
description: View your eBay seller policies
argument-hint: [fulfillment|payment|return]
---

# View eBay Seller Policies

Check your configured seller policies.

## Task

1. Get policy type from `$1` (fulfillment, payment, or return)
   - If not provided, show all three types

2. Use eBay MCP tool `ebay_get_policies` for each policy type

3. Display policies in a readable format:
   - Policy name
   - Policy ID
   - Key details (shipping options, payment methods, return window, etc.)

4. If no policies are found:
   - Explain that policies must be set up in eBay Seller Hub
   - Provide link: https://www.ebay.com/sh/policies
   - Policies are required before creating listings

**Note**: You need at least one of each policy type (fulfillment, payment, return) to create eBay listings.
