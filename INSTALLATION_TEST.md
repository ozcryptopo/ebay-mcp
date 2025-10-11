# Plugin Installation Test Guide

This document outlines how to test the eBay Listing Automation plugin installation.

## Pre-Installation Checklist

- [ ] Claude Code is installed and running
- [ ] Bun runtime is installed (`bun --version`)
- [ ] Git is available for cloning
- [ ] eBay Developer account created
- [ ] API credentials obtained from developer.ebay.com

## Test Method 1: Local Marketplace Installation

### Setup

```bash
# Navigate to parent directory
cd /Users/jbwashington/Developer/personal

# Ensure the plugin directory exists
ls -la ebay-mcp/.claude-plugin/
```

Expected output:
```
plugin.json
marketplace.json
```

### Install via Claude Code

```bash
# Start Claude Code
claude

# In Claude Code, run:
/plugin marketplace add /Users/jbwashington/Developer/personal/ebay-mcp

# Expected: Marketplace "ebay-tools" added successfully

# Install the plugin:
/plugin install ebay-listing-automation@ebay-tools

# Expected: Installation prompt with plugin details
# Select "Install now"
```

### Verification Steps

1. **Restart Claude Code**
   ```bash
   # Exit and restart
   exit
   claude
   ```

2. **Check Commands**
   ```bash
   /help
   ```

   Expected commands to appear:
   - `/ebay-auth` - OAuth authentication
   - `/ebay-analyze` - Analyze product photos
   - `/ebay-draft` - Create draft listing
   - `/ebay-publish` - Publish listing
   - `/ebay-orders` - View orders
   - `/ebay-ship` - Ship order
   - `/ebay-feedback` - Leave feedback
   - `/ebay-policies` - View policies
   - `/ebay-status` - Connection status
   - `/ebay-fraud-analysis` - Fraud check

3. **Check Agents**
   ```bash
   /agents
   ```

   Expected agents to appear:
   - Listing Creator
   - Price Researcher
   - Image Analyzer
   - Fulfillment Manager
   - Fraud Analyst

4. **Test MCP Server Connection**
   ```bash
   /ebay-status
   ```

   Expected output:
   - MCP server status: Connected/Not Authenticated
   - Available tools: 12 tools listed
   - Authentication status

5. **Check Plugin Details**
   ```bash
   /plugin
   ```

   Select "Manage Plugins" → "ebay-listing-automation"

   Expected details:
   - Version: 1.0.0
   - Status: Enabled
   - Marketplace: ebay-tools
   - Commands: 10 commands
   - Agents: 5 agents
   - Hooks: Active

## Test Method 2: Manual Directory Installation

### Setup

```bash
# Create plugins directory if needed
mkdir -p ~/.claude/plugins

# Copy plugin (from project root)
cp -r /Users/jbwashington/Developer/personal/ebay-mcp ~/.claude/plugins/ebay-listing-automation

# Install dependencies
cd ~/.claude/plugins/ebay-listing-automation
bun install
```

### Verification

```bash
# Restart Claude Code
claude

# Run same verification steps as Method 1
```

## Post-Installation Configuration

### 1. Environment Setup

```bash
cd ~/.claude/plugins/ebay-listing-automation

# Check if .env.example exists
ls -la .env.example

# Create .env.local
cp .env.example .env.local

# Edit with credentials
# EBAY_API_CLIENT=your-client-id
# EBAY_API_SECRET=your-secret
# EBAY_DEV_ID=your-dev-id
# EBAY_ENV=sandbox
```

### 2. Authentication

```bash
# In Claude Code
/ebay-auth
```

Expected flow:
1. Browser opens with eBay OAuth page
2. Login and authorize application
3. Redirect to callback URL
4. Token saved to `.ebay-tokens.json`
5. Success message in Claude Code

### 3. Final Verification

```bash
/ebay-status
```

Expected output:
```
✅ eBay MCP Server: Connected
✅ Authentication: Valid (expires in X hours)
✅ Environment: sandbox
✅ Available Tools: 12

Tools:
- ebay_create_inventory_item
- ebay_create_offer
- ebay_publish_offer
- ebay_search_by_image
- ebay_search_by_keyword
- ebay_get_orders
- ebay_get_order
- ebay_create_shipping_fulfillment
- ebay_get_buyer_info
- ebay_calculate_fraud_risk
- ebay_get_policies
- ebay_leave_feedback
```

## Common Issues & Solutions

### Issue: Commands not appearing in /help

**Cause**: Plugin not loaded or namespace conflict

**Solution**:
```bash
# Check plugin is installed
/plugin

# Try full command name
/ebay-listing-automation:ebay-status

# Reinstall plugin
/plugin uninstall ebay-listing-automation@ebay-tools
/plugin install ebay-listing-automation@ebay-tools
```

### Issue: MCP server not connecting

**Cause**: Missing dependencies or wrong path

**Solution**:
```bash
# Check Bun is installed
bun --version

# Verify MCP server exists
ls ~/.claude/plugins/ebay-listing-automation/src/mcp-server/index.ts

# Check plugin.json MCP configuration
cat ~/.claude/plugins/ebay-listing-automation/.claude-plugin/plugin.json | jq .mcpServers
```

### Issue: Agents not appearing

**Cause**: Agent files missing or invalid format

**Solution**:
```bash
# Verify agents directory
ls ~/.claude/plugins/ebay-listing-automation/agents/

# Should show:
# listing-creator.md
# price-researcher.md
# image-analyzer.md
# fulfillment-manager.md
# fraud-analyst.md

# Check file format (must have frontmatter)
head ~/.claude/plugins/ebay-listing-automation/agents/listing-creator.md
```

### Issue: Hooks not firing

**Cause**: hooks.json invalid or missing

**Solution**:
```bash
# Validate hooks.json
cat ~/.claude/plugins/ebay-listing-automation/hooks/hooks.json | jq .

# Check plugin.json references hooks
cat ~/.claude/plugins/ebay-listing-automation/.claude-plugin/plugin.json | jq .hooks
```

## Test Workflow: Complete Listing

Once installation is verified, test the complete workflow:

### 1. Setup Test Data

```bash
# Create test item folder
mkdir -p ~/test-listing/nike-shoes

# Add some test images (or use existing)
# cp ~/Pictures/shoe*.jpg ~/test-listing/nike-shoes/
```

### 2. Run Listing Workflow

```bash
# Analyze photos
/ebay-analyze ~/test-listing/nike-shoes

# Expected: Product identification, condition assessment

# Create draft
/ebay-draft ~/test-listing/nike-shoes

# Expected: Draft listing with title, description, price

# Publish (in sandbox)
/ebay-publish [offer-id-from-previous-step]

# Expected: Listing published to eBay sandbox
```

### 3. Test Agents

```bash
# Natural language - should invoke agents
"What product is in ~/test-listing/nike-shoes?"
# → Image Analyzer agent

"What should I price this at?"
# → Price Researcher agent

"Create a listing for these shoes"
# → Listing Creator agent
```

## Success Criteria

Installation is successful when:

- ✅ All 10 commands appear in `/help`
- ✅ All 5 agents appear in `/agents`
- ✅ `/ebay-status` shows "Connected" and "Authenticated"
- ✅ `/plugin` shows plugin as "Enabled"
- ✅ Can analyze test images successfully
- ✅ Can create draft listing
- ✅ Can publish to sandbox
- ✅ Agents respond to natural language
- ✅ Hooks fire on appropriate events

## Rollback Procedure

If installation fails or causes issues:

```bash
# Uninstall via Claude Code
/plugin uninstall ebay-listing-automation@ebay-tools

# Or remove manually
rm -rf ~/.claude/plugins/ebay-listing-automation

# Remove marketplace
/plugin marketplace remove ebay-tools

# Restart Claude Code
exit
claude
```

## Next Steps After Successful Installation

1. Complete eBay Developer setup (seller policies, etc.)
2. Test all slash commands
3. Try each agent with real data
4. Configure custom hooks if needed
5. Move to production environment when ready

## Support

If installation issues persist:
- Check logs: `~/.claude/logs/`
- GitHub Issues: https://github.com/jbwashington/ebay-mcp/issues
- Review QUICKSTART.md for setup details
- Consult Claude Code plugin documentation

---

**Last Updated**: January 11, 2025
**Tested With**: Claude Code latest, Bun 1.1.38
**Status**: Ready for testing
