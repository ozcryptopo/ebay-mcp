---
description: Create a draft eBay listing from analyzed item
argument-hint: [folder_path]
allowed-tools: Bash(find:*), Bash(ls:*)
---

# Create eBay Draft Listing

Create a draft eBay listing for an item.

## Prerequisites

If the item hasn't been analyzed yet, run `/ebay-analyze` first.

## Task

1. If folder path provided as `$1`, use it. Otherwise ask the user for the item folder path.

2. Get the item analysis (either from previous conversation or by analyzing now)

3. Generate a unique SKU in format: `SKU-YYYYMMDD-XXX` where XXX is a sequential number

4. Prepare listing data:
   - **Title**: SEO-optimized, 80 chars max
   - **Description**: Detailed HTML description including:
     - Product details
     - Condition description
     - Measurements (if any)
     - Flaws/defects (be transparent!)
     - Shipping policy (free USPS Ground)
     - Return policy (30-day)
     - "From smoke-free, pet-free home"
   - **Category**: Determine appropriate eBay category ID
   - **Price**: Suggested competitive price
   - **Images**: Upload to eBay or use hosted URLs
   - **Item Specifics**: All relevant aspects (Brand, Size, Color, Condition, etc.)

5. Use eBay MCP tools to create the listing:
   - `ebay_create_inventory_item` with SKU and product details
   - `ebay_create_offer` to create the draft listing

6. Report back to user:
   - SKU created
   - Offer ID
   - Draft listing preview
   - Next steps: review and publish with `/ebay-publish`

**Important**: This creates a DRAFT listing only. It won't be visible on eBay until published.
