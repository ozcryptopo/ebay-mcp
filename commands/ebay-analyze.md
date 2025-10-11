---
description: Analyze item photos and identify product details
argument-hint: [folder_path]
---

# Analyze eBay Item Photos

Analyze photos of an item to extract product details, condition, and create a listing draft.

## Task

1. Load all images from the folder: `$1` (or ask user for path if not provided)

2. Analyze the images to identify:
   - Brand and model
   - Category (sneakers, jacket, jeans, etc.)
   - Size (from tags)
   - Color/colorway
   - Condition (examine closely for wear, stains, flaws)
   - Any measurements shown in photos
   - Any visible flaws or defects
   - Material/fabric (from tags)
   - Special features (limited edition, collaboration, etc.)

3. For sneakers specifically, check:
   - Outsole wear
   - Midsole condition (yellowing, cracking)
   - Upper condition (creasing, scuffs, stains)
   - Original box and accessories
   - Rate condition: DS, VNDS, 9/10, 8/10, etc.

4. Create a structured analysis with:
   - SEO-optimized title (80 chars max)
   - Detailed description
   - Condition grade and details
   - List of any flaws
   - Suggested keywords
   - Item Specifics (aspects) as key-value pairs

5. Use the eBay MCP tool `ebay_search_by_image` with the main product photo to find similar listings

6. Use the eBay MCP tool `ebay_search_by_keyword` with brand + model to research pricing

7. Suggest a competitive starting price based on similar listings

Output the complete analysis and ask if the user wants to create a draft listing.
