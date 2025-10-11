#!/usr/bin/env bash
# Check eBay MCP connection on session start

# Check if eBay MCP server is configured
if ! grep -q '"ebay"' ~/.claude/mcp-servers.json 2>/dev/null; then
  echo "⚠️  eBay MCP server not configured. This plugin requires the eBay MCP server."
  echo "📝 The plugin should auto-configure the MCP server."
  echo "💡 Try restarting Claude Code to load the plugin."
  exit 0
fi

# Check if environment variables are set
if [ -z "$EBAY_API_CLIENT" ]; then
  echo "⚠️  eBay credentials not found in environment."
  echo "📝 Make sure .env.local or .env.production.local contains:"
  echo "   - EBAY_API_CLIENT"
  echo "   - EBAY_API_SECRET"
  echo "   - EBAY_DEV_ID"
  echo "💡 Run: bun run auth (or use /ebay-auth) to authenticate"
  exit 0
fi

# All checks passed
echo "✅ eBay plugin ready"
ENV=${EBAY_ENV:-sandbox}
echo "🌍 Environment: $ENV"
