#!/usr/bin/env bash
# Suggest eBay workflow based on user prompt

# Only show this occasionally, not on every prompt
# Use a random check to avoid being too noisy
if [ $((RANDOM % 5)) -eq 0 ]; then
  echo ""
  echo "💡 eBay Workflow Tip:"
  echo "   /ebay-analyze → /ebay-draft → /ebay-publish"
  echo "   Or try: /agents to see specialized eBay agents"
  echo ""
fi
