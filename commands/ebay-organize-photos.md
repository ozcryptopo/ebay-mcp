---
description: Organize photos from iCloud inbox into product folders
---

# Organize Photos from Inbox

Manually trigger the photo organization process. Scans the iCloud eBay inbox folder for new photos, groups them by time, analyzes products, and creates organized folders ready for listing creation.

## Usage

```bash
# Organize all photos in inbox
/ebay-organize-photos

# Check inbox first
/ebay-organize-photos --dry-run
```

## What It Does

1. **Scans inbox** for new photos (*.jpg, *.jpeg, *.png, *.heic)
2. **Groups photos** by time gaps (5+ minutes = new item)
3. **Analyzes products** using AI to identify brand, model, colorway
4. **Creates folders** in organized/ with descriptive names
5. **Moves photos** from inbox to organized folders
6. **Generates metadata.json** with product info
7. **Sends notification** when complete

## Example Output

```
🔍 Found 12 photos in inbox
📊 Grouped into 2 items
🤖 Analyzing item 1...
   └─ Nike Air Jordan 1 Chicago
📁 Created: organized/nike-air-jordan-1-chicago-size-10/
📸 Moved 8 photos
🤖 Analyzing item 2...
   └─ Adidas Yeezy 350 Bred
📁 Created: organized/adidas-yeezy-350-bred-size-9.5/
📸 Moved 4 photos
✅ Organization complete!
```

## Automatic Mode

Instead of running manually, you can enable automatic organization:

```bash
# Setup automatic watching (one-time setup)
bash scripts/setup-photo-workflow.sh

# Photos will auto-organize when added to inbox
# You'll get macOS notifications when complete
```

## Next Steps

After organization:

```bash
# See what's ready for listing
/ebay-list-ready

# Create listings
/ebay-analyze organized/nike-air-jordan-1-chicago-size-10
/ebay-draft organized/nike-air-jordan-1-chicago-size-10
/ebay-publish [offer-id]
```

## Troubleshooting

**No photos found:**
- Check inbox path: `~/Library/Mobile Documents/com~apple~CloudDocs/eBay/inbox`
- Ensure photos are synced from iCloud
- Verify file extensions (.jpg, .png, .heic)

**Wrong product detection:**
- Rename folder manually after organization
- Or use: `/ebay-reanalyze [folder]`

**Photos not grouping correctly:**
- Adjust time gap in script (default: 5 minutes)
- Manually move photos between folders

## Configuration

Inbox location (default):
```
/Users/jbwashington/Library/Mobile Documents/com~apple~CloudDocs/eBay/inbox
```

Organized folder:
```
/Users/jbwashington/Library/Mobile Documents/com~apple~CloudDocs/eBay/organized
```

## Related Commands

- `/ebay-list-ready` - View all organized folders
- `/ebay-batch-draft` - Create drafts for all ready items
- `/ebay-cleanup-inbox` - Archive processed photos

See: PHOTO_WORKFLOW.md for complete workflow documentation
