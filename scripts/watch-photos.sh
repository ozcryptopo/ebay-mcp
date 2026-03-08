#!/usr/bin/env bash
# Photo Watcher - Monitors inbox for new photos and triggers organization

set -euo pipefail

INBOX_DIR="${EBAY_INBOX_DIR:-$HOME/Library/Mobile Documents/com~apple~CloudDocs/eBay/inbox}"
ORGANIZE_SCRIPT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/organize-photos.sh"
LOG_FILE="$HOME/Library/Logs/ebay-photo-watcher.log"
DEBOUNCE_SECONDS=10

log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*" | tee -a "$LOG_FILE"
}

# Check if fswatch is installed
if ! command -v fswatch &> /dev/null; then
    log "fswatch not found. Installing..."
    if command -v brew &> /dev/null; then
        brew install fswatch
    else
        log "ERROR: brew not found. Please install fswatch manually:"
        log "  brew install fswatch"
        exit 1
    fi
fi

# Ensure inbox exists
mkdir -p "$INBOX_DIR"

log "Starting photo watcher on: $INBOX_DIR"
log "Will trigger organization $DEBOUNCE_SECONDS seconds after last change"

# Track last trigger time to debounce
last_trigger=0

# Watch for changes
fswatch -0 --event Created --event Updated "$INBOX_DIR" | while read -d "" event; do
    # Only process image files (including TIFF)
    if [[ "$event" =~ \.(jpg|jpeg|png|heic|tiff|tif|JPG|JPEG|PNG|HEIC|TIFF|TIF)$ ]]; then
        current_time=$(date +%s)
        time_since_last=$((current_time - last_trigger))

        # Debounce: only trigger if enough time has passed
        if [ $time_since_last -ge $DEBOUNCE_SECONDS ]; then
            log "New photo detected: $(basename "$event")"
            log "Waiting ${DEBOUNCE_SECONDS}s for more photos..."

            # Wait for debounce period
            sleep $DEBOUNCE_SECONDS

            # Trigger organization
            log "Triggering organization..."
            bash "$ORGANIZE_SCRIPT"

            last_trigger=$(date +%s)
        fi
    fi
done
