# Quick Install Guide - eBay Listing Automation Plugin

**Installation time: 5 minutes**

## Prerequisites

- Claude Code installed
- Bun runtime: `curl -fsSL https://bun.sh/install | bash`
- eBay Developer account: https://developer.ebay.com

## Install Plugin (3 Steps)

### Step 1: Add Marketplace

```bash
# Start Claude Code
claude

# Add the marketplace
/plugin marketplace add /Users/jbwashington/Developer/personal/ebay-mcp
```

**Alternative (once on GitHub):**
```bash
/plugin marketplace add https://github.com/jbwashington/ebay-mcp
```

### Step 2: Install Plugin

```bash
/plugin install ebay-listing-automation@ebay-tools
```

Select "Install now" when prompted, then restart Claude Code.

### Step 3: Configure & Authenticate

```bash
# Configure environment
cd ~/.claude/plugins/ebay-listing-automation
cp .env.example .env.local

# Edit .env.local with your eBay credentials:
# EBAY_API_CLIENT=your-client-id
# EBAY_API_SECRET=your-secret
# EBAY_DEV_ID=your-dev-id
# EBAY_ENV=sandbox

# Authenticate (in Claude Code)
/ebay-auth

# Verify
/ebay-status
```

## What You Get

### Commands
```bash
/ebay-auth              # Setup OAuth
/ebay-analyze [folder]  # Analyze photos
/ebay-draft [folder]    # Create draft
/ebay-publish [id]      # Publish listing
/ebay-orders            # View orders
/ebay-ship [id]         # Ship order
/ebay-feedback          # Leave feedback
/ebay-policies          # View policies
/ebay-status            # Health check
/ebay-fraud-analysis    # Check buyer risk
```

### AI Agents

Just talk naturally:
- "List these Nike shoes" → **Listing Creator**
- "What should I price this at?" → **Price Researcher**
- "What product is this?" → **Image Analyzer**
- "Ship my orders" → **Fulfillment Manager**
- "Check this buyer" → **Fraud Analyst**

## First Listing (1 Minute)

```bash
# 1. Organize photos
mkdir -p items/my-product
# Add 8-12 photos to folder

# 2. Analyze
/ebay-analyze items/my-product

# 3. Create draft
/ebay-draft items/my-product

# 4. Publish
/ebay-publish [offer-id]
```

**Or just ask naturally:**
```
"List these items in the items/my-product folder"
```

## Verify Installation

```bash
/help          # Should show 10 ebay commands
/agents        # Should show 5 agents
/ebay-status   # Should show "Connected"
```

## Troubleshooting

**Commands not showing?**
```bash
/plugin
# Check status is "Enabled"
# Restart Claude Code if needed
```

**MCP not connecting?**
```bash
# Check Bun is installed
bun --version

# Re-authenticate
/ebay-auth
```

**Need help?**
- Full guide: See README.md
- Testing: See INSTALLATION_TEST.md
- Validation: Run `bash scripts/validate-installation.sh`

## Quick Reference

| Task | Command | Agent |
|------|---------|-------|
| Setup | `/ebay-auth` | - |
| Analyze product | `/ebay-analyze [folder]` | Image Analyzer |
| Research pricing | Ask: "What's the price for..." | Price Researcher |
| Create listing | `/ebay-draft [folder]` | Listing Creator |
| Publish | `/ebay-publish [id]` | - |
| View orders | `/ebay-orders` | - |
| Ship order | `/ebay-ship [id]` | Fulfillment Manager |
| Check buyer | `/ebay-fraud-analysis [user]` | Fraud Analyst |
| Leave feedback | `/ebay-feedback` | - |

## Going to Production

When ready for real listings:

1. Get production credentials from developer.ebay.com
2. Update `.env.local` with `EBAY_ENV=production`
3. Re-authenticate: `/ebay-auth`
4. Start listing!

## Support

- Documentation: README.md
- Issues: https://github.com/jbwashington/ebay-mcp/issues
- eBay API: https://developer.ebay.com

---

**Happy selling!** 🎉
