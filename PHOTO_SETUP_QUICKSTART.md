# Photo Workflow - Quick Setup Guide

Get your automated photo workflow running in 5 minutes.

## One-Time Setup (Mac)

```bash
# 1. Run setup script
cd /Users/jbwashington/Developer/personal/ebay-mcp
bash scripts/setup-photo-workflow.sh

# 2. Verify automation is running
launchctl list | grep ebay-photo-organizer

# ✅ Should show: com.ebay.photo-organizer
```

## One-Time Setup (iPhone)

### Create Shortcuts Automation

1. Open **Shortcuts** app on iPhone
2. Tap **+** to create new shortcut
3. Name it: **"Save to eBay Inbox"**
4. Add these actions:
   - **Get Latest Photos** (ask each time for number)
   - **Save File**
     - Destination: iCloud Drive/eBay/inbox
     - Overwrite: No
   - **Show Notification**
     - Title: "eBay Photos"
     - Body: "Saved to inbox"

5. Tap **•••** menu → Add to Home Screen
6. Done! Now you have a one-tap shortcut

## Daily Workflow

### On iPhone (Taking Photos)

```
1. 📸 Take 8-12 photos of item
   - Front, back, sides
   - Close-ups of tags/logos
   - Any flaws
   - Size label

2. 📤 Tap "Save to eBay Inbox" shortcut
   - Select number of photos
   - Photos upload to iCloud

3. ✅ Done! Sync happens automatically
```

### Automatic (Background)

```
- iCloud syncs photos to Mac
- Watcher detects new photos
- Auto-converts HEIC/TIFF → JPG (if needed)
- AI analyzes and organizes
- You get notification:
  "✅ Organized: Nike Air Jordan 1 Chicago"
```

**Automatic Format Conversion:**
- HEIC files (iPhone default) → JPG
- TIFF files → JPG
- No manual conversion needed!
- Happens automatically in background

### On Mac (Creating Listings)

```bash
# 1. Check what's ready
/ebay-list-ready

# 2. Create all drafts at once
/ebay-batch-draft

# 3. Review and publish
/ebay-publish [offer-id]
```

## Folder Structure

```
iCloud/eBay/
├── inbox/          # Drop photos here (iPhone)
└── organized/      # Auto-organized (Mac)
    ├── nike-air-jordan-1-chicago-size-10/
    ├── adidas-yeezy-350-bred-size-9.5/
    └── ...
```

## Commands Reference

| Command | What It Does |
|---------|--------------|
| `/ebay-organize-photos` | Manually trigger organization |
| `/ebay-list-ready` | See what's ready for listing |
| `/ebay-batch-draft` | Create drafts for all items |
| `/ebay-publish [id]` | Publish a draft |

## Check Status

```bash
# Is automation running?
launchctl list | grep ebay-photo-organizer

# View logs
tail -f ~/Library/Logs/ebay-photo-organizer.log

# Test manually
bash scripts/organize-photos.sh
```

## Troubleshooting

### Photos not organizing?

```bash
# Check if inbox has photos
ls -la ~/Library/Mobile\ Documents/com~apple~CloudDocs/eBay/inbox/

# Check automation is running
launchctl list | grep ebay-photo-organizer

# Restart automation
launchctl unload ~/Library/LaunchAgents/com.ebay.photo-organizer.plist
launchctl load ~/Library/LaunchAgents/com.ebay.photo-organizer.plist
```

### iPhone photos not syncing?

- Check iCloud Drive is enabled: Settings → Apple ID → iCloud → iCloud Drive
- Check eBay folder exists in Files app
- Check storage space available
- Try manual sync: Force quit Files app and reopen

### Notification not appearing?

```bash
# Check notification permissions for Terminal
System Settings → Notifications → Terminal → Allow

# Test notification
osascript -e 'display notification "Test" with title "eBay Organizer"'
```

## Complete Documentation

For detailed information, see:
- **PHOTO_WORKFLOW.md** - Complete workflow guide
- **README.md** - Plugin overview

## Time Savings

**Per Item:**
- Old way: ~13 minutes (transfer + organize + identify)
- New way: ~30 seconds (just take photos)
- **Saved: ~12.5 minutes per item**

**10 items/week = 2 hours saved per week!**

---

**Ready?** Run: `bash scripts/setup-photo-workflow.sh`
