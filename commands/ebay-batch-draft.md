---
description: Create draft listings for all organized items at once
---

# Batch Create Drafts

Automatically create eBay draft listings for all organized items in the ready folder. Processes multiple items in one command.

## Usage

```bash
# Create drafts for all ready items
/ebay-batch-draft

# Preview without creating
/ebay-batch-draft --dry-run

# Create drafts for specific items
/ebay-batch-draft nike-* adidas-*
```

## What It Does

For each organized folder:
1. **Analyzes photos** using Image Analyzer agent
2. **Researches pricing** using Price Researcher agent
3. **Creates inventory item** via eBay API
4. **Creates draft offer** with optimized title, description, pricing
5. **Generates report** with all offer IDs

## Example Output

```
🚀 Batch Draft Creation
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Found 3 items to process...

[1/3] nike-air-jordan-1-chicago-size-10
   🤖 Analyzing product...
   💰 Researching market prices...
   📝 Creating draft listing...
   ✅ Draft created: offer-abc123

[2/3] adidas-yeezy-350-bred-size-9.5
   🤖 Analyzing product...
   💰 Researching market prices...
   📝 Creating draft listing...
   ✅ Draft created: offer-def456

[3/3] supreme-box-logo-tee-black-size-large
   🤖 Analyzing product...
   💰 Researching market prices...
   📝 Creating draft listing...
   ✅ Draft created: offer-ghi789

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ Created 3 draft listings

📋 Offer IDs:
   1. offer-abc123 - Nike Air Jordan 1 Chicago
   2. offer-def456 - Adidas Yeezy 350 Bred
   3. offer-ghi789 - Supreme Box Logo Tee

💡 Next steps:
   Review drafts in eBay Seller Hub
   Publish: /ebay-publish [offer-id]
   Or publish all: /ebay-batch-publish
```

## Review Drafts

Before publishing, review your drafts:

```bash
# View all draft listings
/ebay-drafts

# View specific draft
/ebay-draft-details offer-abc123
```

## Publishing

Publish individually after review:

```bash
# Publish one at a time
/ebay-publish offer-abc123
/ebay-publish offer-def456
/ebay-publish offer-ghi789
```

Or publish all at once:

```bash
# Publish all created drafts
/ebay-batch-publish
```

## Error Handling

If any item fails:
- Continues processing remaining items
- Shows error details for failed items
- Provides suggestions for fixes

Example with errors:

```
[1/3] nike-air-jordan-1-chicago-size-10
   ✅ Draft created: offer-abc123

[2/3] adidas-yeezy-350-bred-size-9.5
   ❌ Error: Insufficient photos (4 found, 6 required)
   💡 Add more photos and retry

[3/3] supreme-box-logo-tee-black-size-large
   ✅ Draft created: offer-ghi789

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ Created 2 of 3 drafts
⚠️  1 item needs attention
```

## Selective Processing

Process only specific patterns:

```bash
# Only Nike items
/ebay-batch-draft "nike-*"

# Only size 10 items
/ebay-batch-draft "*-size-10"

# Multiple patterns
/ebay-batch-draft "nike-*" "adidas-*"
```

## Dry Run Mode

Preview what would be created:

```bash
/ebay-batch-draft --dry-run
```

Output:
```
🔍 Dry Run - No drafts will be created

Would process 3 items:
1. nike-air-jordan-1-chicago-size-10 (8 photos) ✅
2. adidas-yeezy-350-bred-size-9.5 (10 photos) ✅
3. supreme-box-logo-tee-black-size-large (6 photos) ✅

Estimated time: ~3 minutes
```

## Performance

- **Per item**: ~45-60 seconds
  - Analysis: ~15s
  - Pricing research: ~15s
  - Draft creation: ~15s
- **Parallel processing**: Up to 3 items at once
- **Rate limits**: Respects eBay API limits

## Configuration

Customize batch behavior in `.ebay-batch-config.json`:

```json
{
  "batch_draft": {
    "parallel_items": 3,
    "skip_existing_drafts": true,
    "require_min_photos": 6,
    "auto_price_research": true,
    "save_reports": true
  }
}
```

## Related Commands

- `/ebay-list-ready` - See what's available to draft
- `/ebay-organize-photos` - Organize new photos first
- `/ebay-drafts` - View all existing drafts
- `/ebay-batch-publish` - Publish all drafts
- `/ebay-analyze [folder]` - Analyze single item

## Time Savings

| Items | Manual Time | Batch Time | Saved |
|-------|------------|------------|-------|
| 3 items | ~120 min | ~3 min | ~117 min |
| 5 items | ~200 min | ~5 min | ~195 min |
| 10 items | ~400 min | ~10 min | ~390 min |

See: PHOTO_WORKFLOW.md for complete workflow
