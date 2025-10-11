---
description: Check eBay MCP connection and authentication status
---

# eBay MCP Status Check

Check the status of your eBay MCP integration.

## Task

1. Check if the eBay MCP server is connected:
   - Use `/mcp` command
   - Verify "ebay" server is listed and connected

2. Test authentication by calling `ebay_get_policies` with type "fulfillment"

3. Report status:
   - ✅ MCP server connected
   - ✅ Authentication working
   - ✅ Policies found (or guide user to set them up)
   - ℹ️ Environment: sandbox or production
   - ℹ️ Available tools count

4. If any issues:
   - Check `.env.local` or `.env.production.local` has credentials
   - Check if refresh token exists
   - Suggest running `/ebay-auth` if authentication fails
   - Suggest checking MCP configuration with `/mcp`

5. Show quick stats if available:
   - Number of active listings (if accessible)
   - Recent orders count
   - Seller policies configured

This is a health check to ensure everything is set up correctly!
