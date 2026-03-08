#!/usr/bin/env bash
# Setup Script for Automated Photo Workflow

set -e

ICLOUD_EBAY="${EBAY_PHOTOS_DIR:-$HOME/Library/Mobile Documents/com~apple~CloudDocs/eBay}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PLUGIN_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
LAUNCH_AGENTS="$HOME/Library/LaunchAgents"
PLIST_FILE="$LAUNCH_AGENTS/com.ebay.photo-organizer.plist"

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo "🎉 eBay Photo Workflow Setup"
echo "=============================="
echo ""

# Check if fswatch is installed
if ! command -v fswatch &> /dev/null; then
    echo -e "${YELLOW}⚠${NC}  fswatch not found. Installing with Homebrew..."
    if command -v brew &> /dev/null; then
        brew install fswatch
    else
        echo "❌ Homebrew not found. Please install fswatch manually:"
        echo "   brew install fswatch"
        exit 1
    fi
fi

# Check if jq is installed
if ! command -v jq &> /dev/null; then
    echo -e "${YELLOW}⚠${NC}  jq not found. Installing with Homebrew..."
    if command -v brew &> /dev/null; then
        brew install jq
    else
        echo "❌ Homebrew not found. Please install jq manually:"
        echo "   brew install jq"
        exit 1
    fi
fi

# Create directory structure
echo -e "${BLUE}📁 Creating folder structure...${NC}"
mkdir -p "$ICLOUD_EBAY/inbox"
mkdir -p "$ICLOUD_EBAY/organized"
mkdir -p "$HOME/Library/Logs"

echo -e "${GREEN}✓${NC} Created:"
echo "   - $ICLOUD_EBAY/inbox"
echo "   - $ICLOUD_EBAY/organized"
echo ""

# Make scripts executable
echo -e "${BLUE}🔧 Setting up scripts...${NC}"
chmod +x "$SCRIPT_DIR/organize-photos.sh"
chmod +x "$SCRIPT_DIR/watch-photos.sh"

echo -e "${GREEN}✓${NC} Scripts ready"
echo ""

# Create launchd plist
echo -e "${BLUE}⚙️  Creating launchd automation...${NC}"

mkdir -p "$LAUNCH_AGENTS"

cat > "$PLIST_FILE" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.ebay.photo-organizer</string>

    <key>ProgramArguments</key>
    <array>
        <string>/bin/bash</string>
        <string>$SCRIPT_DIR/watch-photos.sh</string>
    </array>

    <key>RunAtLoad</key>
    <true/>

    <key>KeepAlive</key>
    <true/>

    <key>StandardOutPath</key>
    <string>$HOME/Library/Logs/ebay-photo-organizer.out.log</string>

    <key>StandardErrorPath</key>
    <string>$HOME/Library/Logs/ebay-photo-organizer.err.log</string>

    <key>EnvironmentVariables</key>
    <dict>
        <key>PATH</key>
        <string>/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:/opt/homebrew/bin</string>
    </dict>
</dict>
</plist>
EOF

echo -e "${GREEN}✓${NC} Created launchd configuration"
echo ""

# Load the service
echo -e "${BLUE}🚀 Starting photo organizer service...${NC}"

# Unload if already loaded
launchctl unload "$PLIST_FILE" 2>/dev/null || true

# Load the service
if launchctl load "$PLIST_FILE"; then
    echo -e "${GREEN}✓${NC} Service started successfully"
else
    echo -e "${YELLOW}⚠${NC}  Service may already be running"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo -e "${GREEN}✅ Setup Complete!${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "📱 iPhone Setup:"
echo "   1. Open Shortcuts app"
echo "   2. Create new shortcut: 'Save to eBay Inbox'"
echo "   3. Add actions:"
echo "      - Get Latest Photos"
echo "      - Save to: iCloud Drive/eBay/inbox"
echo "   4. Add to Home Screen"
echo ""
echo "📸 Workflow:"
echo "   1. Take photos on iPhone"
echo "   2. Run 'Save to eBay Inbox' shortcut"
echo "   3. Photos auto-sync via iCloud"
echo "   4. Auto-organized into folders"
echo "   5. Back at Mac: /ebay-list-ready"
echo ""
echo "🔍 Monitor Status:"
echo "   launchctl list | grep ebay-photo-organizer"
echo ""
echo "📋 View Logs:"
echo "   tail -f ~/Library/Logs/ebay-photo-organizer.log"
echo ""
echo "🛑 Stop Service:"
echo "   launchctl unload $PLIST_FILE"
echo ""
echo "🔄 Restart Service:"
echo "   launchctl unload $PLIST_FILE"
echo "   launchctl load $PLIST_FILE"
echo ""
echo "For help: See PHOTO_WORKFLOW.md"
echo ""
