#!/usr/bin/env bash
# Log eBay listing creation activity

LOG_DIR="${CLAUDE_PLUGIN_ROOT}/logs"
LOG_FILE="${LOG_DIR}/listing-activity.log"

# Create log directory if it doesn't exist
mkdir -p "$LOG_DIR"

# Get timestamp
TIMESTAMP=$(date "+%Y-%m-%d %H:%M:%S")

# Get environment
ENV=${EBAY_ENV:-sandbox}

# Log the activity (tool use details come from environment variables set by hooks)
echo "[$TIMESTAMP] [$ENV] Listing activity: ${TOOL_NAME:-unknown}" >> "$LOG_FILE"

# Also log to console for immediate feedback
echo "📝 Listing activity logged"
