---
description: Show all organized folders ready for listing creation
---

# List Ready Items

Display all organized product folders that are ready for listing creation. Shows folder names, photo counts, and metadata for each item.

## Usage

```bash
# Show all ready items
/ebay-list-ready

# Show with details
/ebay-list-ready --verbose
```

## Example Output

```
📦 Ready for Listing (3 items)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1. nike-air-jordan-1-chicago-size-10
   📸 8 photos
   📅 Organized: 2025-01-11 10:30 AM
   📍 organized/nike-air-jordan-1-chicago-size-10/
   ✅ Ready

2. adidas-yeezy-350-bred-size-9.5
   📸 10 photos
   📅 Organized: 2025-01-11 11:15 AM
   📍 organized/adidas-yeezy-350-bred-size-9.5/
   ✅ Ready

3. supreme-box-logo-tee-black-size-large
   📸 6 photos
   📅 Organized: 2025-01-11 12:00 PM
   📍 organized/supreme-box-logo-tee-black-size-large/
   ✅ Ready

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

💡 Next steps:
   /ebay-analyze [folder]    - Analyze product details
   /ebay-draft [folder]      - Create draft listing
   /ebay-batch-draft         - Create all drafts at once
```

## Verbose Output

With `--verbose`, shows full metadata:

```json
{
  "folder": "nike-air-jordan-1-chicago-size-10",
  "photos": {
    "count": 8,
    "files": ["IMG_1234.jpg", "IMG_1235.jpg", ...],
    "organized_date": "2025-01-11T15:30:00Z"
  },
  "product": {
    "brand": "Nike",
    "model": "Air Jordan 1 High OG",
    "colorway": "Chicago",
    "size": "10"
  },
  "listing_status": "ready"
}
```

## Filtering

```bash
# Show only Nike items
/ebay-list-ready --brand nike

# Show only items with 10+ photos
/ebay-list-ready --min-photos 10

# Show items organized today
/ebay-list-ready --today
```

## Workflow

Typical workflow after seeing ready items:

```bash
# 1. List what's ready
/ebay-list-ready

# 2. Pick an item and analyze
/ebay-analyze organized/nike-air-jordan-1-chicago-size-10

# 3. Create draft listing
/ebay-draft organized/nike-air-jordan-1-chicago-size-10

# 4. Publish to eBay
/ebay-publish [offer-id]

# 5. Repeat for next item
```

## Batch Processing

To process multiple items at once:

```bash
# Create drafts for all ready items
/ebay-batch-draft

# This will:
# 1. Analyze each folder
# 2. Create draft listings
# 3. Show all offer IDs
# 4. You review and publish individually
```

## Status Indicators

- ✅ **Ready** - Has photos, can create listing
- ⚠️ **Few Photos** - Less than 6 photos (add more)
- ⏳ **Processing** - Currently being analyzed
- 📝 **Draft Created** - Listing draft exists
- 🚀 **Published** - Live on eBay

## Folder Location

Organized folders are in:
```
/Users/jbwashington/Library/Mobile Documents/com~apple~CloudDocs/eBay/organized/
```

## Related Commands

- `/ebay-organize-photos` - Organize new photos from inbox
- `/ebay-batch-draft` - Create drafts for all items
- `/ebay-analyze [folder]` - Analyze specific item
- `/ebay-draft [folder]` - Create listing for item

See: PHOTO_WORKFLOW.md for complete workflow
