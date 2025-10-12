# Automated Photo Organization Workflow

Complete workflow for capturing photos on your phone, syncing via iCloud, and automatically organizing them for eBay listing creation.

## Overview

1. **Take photos** on iPhone/iPad
2. **Save to iCloud** → `/Users/jbwashington/Library/Mobile Documents/com~apple~CloudDocs/eBay`
3. **Auto-organize** → Script detects new photos, uses AI to identify products, creates organized folders
4. **Create listings** → Use Claude Code slash commands on organized folders

## Folder Structure

```
iCloud eBay/
├── inbox/                           # Drop new photos here (iPhone saves here)
│   ├── IMG_1234.jpg
│   ├── IMG_1235.jpg
│   └── ...
│
└── organized/                       # Auto-organized by product
    ├── nike-air-jordan-1-chicago/
    │   ├── IMG_1234.jpg
    │   ├── IMG_1235.jpg
    │   └── metadata.json
    ├── adidas-yeezy-350-bred/
    │   └── ...
    └── ...
```

## iPhone/iPad Setup

### Option 1: iCloud Photos Folder (Recommended)

1. **On iPhone:**
   - Open Files app
   - Navigate to iCloud Drive → eBay → inbox
   - Take photos with Camera app
   - Open Photos app → Select photos → Share → Save to Files
   - Choose: iCloud Drive/eBay/inbox

2. **Shortcuts App Automation:**
   ```
   Create shortcut: "Save to eBay Inbox"
   - Get Latest Photos (ask each time for count)
   - Save to iCloud Drive/eBay/inbox
   - Show notification "Saved to eBay inbox"
   ```

### Option 2: Photo Stream with Auto-Import

1. Enable iCloud Photo Library
2. Use automation script to monitor and move new photos

## Automated Organization System

### How It Works

1. **Folder Watcher** monitors `inbox/` for new photos (JPG, PNG, HEIC, TIFF)
2. **Format Converter** automatically converts HEIC/TIFF to JPG for eBay compatibility
3. **AI Analyzer** identifies products from images using Claude
4. **Auto-Organizer** creates folders with product names
5. **Metadata Creator** generates JSON with product info
6. **Ready for Listing** organized folders ready for `/ebay-draft`

#### Automatic Format Conversion

The system automatically handles iPhone's HEIC format and TIFF files:

- **HEIC → JPG** - Converts Apple's HEIC format to standard JPG
- **TIFF → JPG** - Converts TIFF images to JPG
- **Quality**: 85% (optimal for eBay uploads)
- **Tool**: Uses macOS built-in `sips` (no extra software needed)
- **Cleanup**: Removes original files after successful conversion

Supported input formats:
- ✅ JPG/JPEG (no conversion needed)
- ✅ PNG (no conversion needed)
- ✅ HEIC (converted to JPG automatically)
- ✅ TIFF/TIF (converted to JPG automatically)

### Installation

```bash
# Install the photo organization system
cd /Users/jbwashington/Developer/personal/ebay-mcp

# Run setup script (creates folders, installs watcher)
bash scripts/setup-photo-workflow.sh
```

### Manual Organization (When Automation is Off)

```bash
# Organize photos from inbox
/ebay-organize-photos

# Or organize specific folder
/ebay-organize-photos "/path/to/photos"
```

## Complete Workflow

### Step 1: Capture Photos (On the Go)

**On iPhone:**
1. Take 8-12 photos of item
2. Capture:
   - Front view
   - Back view
   - Side views
   - Close-ups of logo/tags
   - Any flaws/defects
   - Size tag/label
   - Box/packaging (if applicable)

3. Save to eBay inbox:
   - Use "Save to eBay Inbox" shortcut
   - Or manually save to Files → iCloud Drive/eBay/inbox

### Step 2: Auto-Sync (Automatic)

iCloud syncs photos to your Mac automatically.

**Monitor sync status:**
```bash
# Check if photos are synced
ls -lh "/Users/jbwashington/Library/Mobile Documents/com~apple~CloudDocs/eBay/inbox"
```

### Step 3: Auto-Organize (Automatic)

**Background process watches for new photos:**

1. Detects new images in inbox/
2. Analyzes first image to identify product
3. Creates organized folder: `nike-air-jordan-1-chicago-size-10/`
4. Moves all related photos to folder
5. Creates metadata.json with initial analysis

**You'll get a notification:**
```
✅ Organized: Nike Air Jordan 1 Chicago
📁 /organized/nike-air-jordan-1-chicago-size-10/
📸 8 photos moved
```

### Step 4: Create Listing (When You're Back at Computer)

```bash
# Start Claude Code
claude

# Check organized folders
/ebay-list-ready

# Creates listing from organized folder
/ebay-analyze organized/nike-air-jordan-1-chicago-size-10
/ebay-draft organized/nike-air-jordan-1-chicago-size-10
/ebay-publish [offer-id]
```

**Or use natural language:**
```
"List the Nike Jordan 1s from the organized folder"
```

## Automation Setup

### Option 1: launchd (macOS Native - Recommended)

Runs in background, starts on login, monitors folder changes.

```bash
# Install automation
bash scripts/setup-photo-workflow.sh

# Check status
launchctl list | grep ebay-photo-organizer

# View logs
tail -f ~/Library/Logs/ebay-photo-organizer.log
```

**Configuration:** `~/Library/LaunchAgents/com.ebay.photo-organizer.plist`

### Option 2: fswatch (Alternative)

Real-time file system monitoring.

```bash
# Install fswatch
brew install fswatch

# Run manually (for testing)
bash scripts/watch-photos.sh

# Or run in background
nohup bash scripts/watch-photos.sh > ~/Library/Logs/ebay-watcher.log 2>&1 &
```

### Option 3: Manual Trigger

Run organization manually when you're ready:

```bash
# In Claude Code
/ebay-organize-photos
```

## Smart Features

### Product Identification

AI analyzes first photo to determine:
- Brand (Nike, Adidas, etc.)
- Model (Air Jordan 1, Yeezy 350, etc.)
- Colorway (Chicago, Bred, etc.)
- Size (from tag photos)

### Folder Naming Convention

```
{brand}-{model}-{colorway}-{size}

Examples:
- nike-air-jordan-1-chicago-size-10
- adidas-yeezy-350-bred-size-9.5
- nike-dunk-low-panda-size-11
- supreme-box-logo-tee-black-size-large
```

### Metadata Generation

Each organized folder gets `metadata.json`:

```json
{
  "product": {
    "brand": "Nike",
    "model": "Air Jordan 1 High OG",
    "colorway": "Chicago",
    "size": "10",
    "condition": "Pre-owned - Excellent"
  },
  "photos": {
    "count": 8,
    "files": ["IMG_1234.jpg", "IMG_1235.jpg", ...],
    "organized_date": "2025-01-11T15:30:00Z"
  },
  "analysis": {
    "estimated_value": "$250-300",
    "key_features": ["OG colorway", "2015 release", "Great condition"],
    "flaws_detected": ["Minor creasing on toe box"]
  },
  "listing_status": "ready"
}
```

## Troubleshooting

### Photos Not Syncing

**Check iCloud status:**
```bash
# Check iCloud sync status
brctl log --wait --shorten

# Force iCloud sync
killall bird
```

**Verify folder permissions:**
```bash
ls -la "/Users/jbwashington/Library/Mobile Documents/com~apple~CloudDocs/eBay"
```

### Automation Not Running

**Check launchd status:**
```bash
launchctl list | grep ebay-photo-organizer

# If not running, load it:
launchctl load ~/Library/LaunchAgents/com.ebay.photo-organizer.plist

# View errors:
launchctl error ebay-photo-organizer
```

**Check logs:**
```bash
tail -f ~/Library/Logs/ebay-photo-organizer.log
```

### Image Format Conversion Issues

**Conversion failed:**
```bash
# Check sips is available (should be on all macOS)
which sips

# Test manual conversion
sips -s format jpeg -s formatOptions 85 input.heic --out output.jpg

# Check conversion logs
tail -f ~/Library/Logs/ebay-photo-organizer.log | grep -i convert
```

**HEIC files not converting:**
- Ensure you're on macOS (sips is macOS-only)
- Check file isn't corrupted: Try opening in Preview
- Try manual conversion with Image > Export in Preview app

**Converted images look wrong:**
- Adjust quality in `scripts/organize-photos.sh`:
  ```bash
  CONVERT_QUALITY=90  # Increase for higher quality (default: 85)
  ```
- Higher quality = larger file sizes
- eBay recommends: 85-90% for optimal balance

### Wrong Product Detection

**Manual re-organization:**
```bash
# Rename folder manually
mv organized/wrong-name organized/correct-name

# Or use command to re-analyze
/ebay-reanalyze organized/wrong-name
```

**Provide hints:**
```
Create folder with hint: nike-jordan-1
AI will refine to: nike-air-jordan-1-chicago-size-10
```

## Advanced Workflows

### Batch Processing Multiple Items

1. **Separate sessions:**
   - Take all photos for Item 1
   - Run shortcut → saves to inbox
   - Take all photos for Item 2
   - Run shortcut → saves to inbox
   - Repeat...

2. **Automatic batch organization:**
   - Script detects multiple batches
   - Groups photos by time gaps (>5 min = new item)
   - Creates separate folders for each item

3. **Review and list:**
   ```bash
   /ebay-list-ready
   # Shows all organized folders

   # Batch create drafts
   /ebay-batch-draft
   ```

### Custom Organization Rules

**Create `.ebay-rules.json` in inbox:**

```json
{
  "naming": {
    "include_color": true,
    "include_size": true,
    "include_year": false
  },
  "grouping": {
    "time_gap_minutes": 5,
    "min_photos_per_item": 6,
    "max_photos_per_item": 15
  },
  "auto_analyze": true,
  "auto_draft": false
}
```

### Integration with iOS Shortcuts

**"eBay Item Complete" Shortcut:**

```
1. Get Latest Photos (12)
2. Save to iCloud/eBay/inbox
3. Wait 2 seconds
4. Get contents of iCloud/eBay/inbox
5. If count > 0:
   - Show notification "Photos uploaded! Organizing..."
6. Vibrate device
```

## Quick Reference

### iPhone Workflow
1. 📸 Take 8-12 photos
2. 📤 Share → Save to Files → iCloud/eBay/inbox
3. ✅ Done! (auto-organizes in background)

### Mac Workflow (When You're Back)
1. 💻 Open Claude Code
2. 📋 `/ebay-list-ready` - See what's ready
3. 🤖 `/ebay-analyze [folder]` - Analyze product
4. 📝 `/ebay-draft [folder]` - Create listing
5. 🚀 `/ebay-publish [offer-id]` - Go live!

### Commands

| Command | Description |
|---------|-------------|
| `/ebay-organize-photos` | Manually trigger organization |
| `/ebay-list-ready` | Show all organized folders ready for listing |
| `/ebay-batch-draft` | Create drafts for all ready folders |
| `/ebay-reanalyze [folder]` | Re-analyze product identification |
| `/ebay-cleanup-inbox` | Archive processed photos |

## Time Savings

| Step | Without Automation | With Automation | Saved |
|------|-------------------|-----------------|-------|
| Transfer photos from phone | 5 min | 30 sec | ~4.5 min |
| Organize into folders | 3 min | 0 sec | ~3 min |
| Initial product identification | 5 min | 0 sec | ~5 min |
| **Total per item** | **13 min** | **30 sec** | **~12.5 min** |

**With 10 items/week:** Save ~2 hours/week

## Security & Privacy

- Photos stored in your personal iCloud (private)
- No photos uploaded to external services
- AI analysis runs locally via Claude Code
- Metadata stays on your machine
- No tracking or telemetry

## Support

**Setup help:**
- Run: `bash scripts/setup-photo-workflow.sh --help`
- Check: `~/Library/Logs/ebay-photo-organizer.log`

**Issues:**
- GitHub: https://github.com/jbwashington/ebay-mcp/issues
- Label: "photo-workflow"

---

**Next:** Run `bash scripts/setup-photo-workflow.sh` to get started!
