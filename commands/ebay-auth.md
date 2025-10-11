---
description: Authenticate with eBay OAuth
allowed-tools: Bash(bun:*)
---

# eBay OAuth Authentication

Authenticate with eBay to get a refresh token for API access.

## Instructions

Run the authentication script:

```bash
!`bun run auth`
```

This will:
1. Start a local web server on port 3000
2. Open your browser to eBay's authorization page
3. After you grant access, save the refresh token to `.env.production.local`
4. The token is valid for 18 months

If you prefer to use the sandbox environment:

```bash
!`EBAY_ENV=sandbox bun run auth`
```

The refresh token will be automatically used by the eBay MCP server for all API calls.
