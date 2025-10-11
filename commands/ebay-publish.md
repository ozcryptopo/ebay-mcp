---
description: Publish a draft eBay listing to make it live
argument-hint: [offer_id]
---

# Publish eBay Listing

Publish a draft offer to create a live eBay listing.

## Task

1. Get the offer ID from `$1` or ask the user

2. Confirm with user:
   - "Are you ready to publish offer `[offer_id]`?"
   - "This will create a LIVE eBay listing visible to buyers."
   - Show any relevant listing details if available

3. Use eBay MCP tool `ebay_publish_offer` with the offer ID

4. Report success:
   - Listing ID
   - Offer ID
   - Link to view on eBay (if available)
   - Remind user to:
     - Package the item
     - Label the box with item number
     - Don't seal the box yet

5. Save the published listing details for reference
