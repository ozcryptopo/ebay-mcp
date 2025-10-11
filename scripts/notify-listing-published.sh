#!/usr/bin/env bash
# Notify when a listing is published

ENV=${EBAY_ENV:-sandbox}

if [ "$ENV" = "production" ]; then
  echo "🎉 LISTING PUBLISHED TO LIVE EBAY!"
  echo "📦 Don't forget to:"
  echo "   1. Package the item"
  echo "   2. Label the box with item number"
  echo "   3. Place in shipping area (don't seal yet)"
  echo ""
  echo "💡 When it sells, use /ebay-ship to add tracking"
else
  echo "✅ Listing published to SANDBOX"
  echo "🧪 This is a test environment - not visible on live eBay"
fi
