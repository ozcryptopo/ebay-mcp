# eBay Listing Automation - Plugin Architecture

This document explains the Claude Code plugin architecture for this project.

## Plugin Structure

```
ebay-listing-automation/
├── .claude-plugin/          # Plugin metadata
│   └── plugin.json         # Manifest with MCP & hooks config
│
├── agents/                  # Specialized AI agents (4 total)
│   ├── listing-creator.md  # End-to-end listing workflow
│   ├── price-researcher.md # Market analysis and pricing
│   ├── image-analyzer.md   # Product identification
│   └── fulfillment-manager.md # Order processing
│
├── commands/                # Slash commands (9 total)
│   ├── ebay-auth.md        # OAuth authentication
│   ├── ebay-analyze.md     # Image analysis
│   ├── ebay-draft.md       # Draft creation
│   ├── ebay-publish.md     # Listing publication
│   ├── ebay-orders.md      # Order management
│   ├── ebay-ship.md        # Shipping processing
│   ├── ebay-feedback.md    # Buyer feedback
│   ├── ebay-policies.md    # Policy viewing
│   └── ebay-status.md      # Connection status
│
├── hooks/                   # Automation hooks
│   └── hooks.json          # Hook configurations
│
├── scripts/                 # Hook scripts
│   ├── check-ebay-connection.sh
│   ├── log-listing-activity.sh
│   ├── notify-listing-published.sh
│   └── suggest-workflow.sh
│
├── src/                     # MCP server implementation
│   ├── mcp-server/
│   │   └── index.ts        # Main MCP server
│   ├── lib/
│   │   ├── ebay-client.ts  # eBay API wrapper
│   │   ├── token-manager.ts # OAuth management
│   │   └── image-analyzer.ts # Analysis helpers
│   ├── scripts/
│   │   └── auth.ts         # OAuth authentication
│   └── types/
│       └── ebay.ts         # TypeScript definitions
│
├── package.json             # Bun dependencies
├── tsconfig.json            # TypeScript config
├── .env.example             # Environment template
├── README.md                # Main documentation
├── QUICKSTART.md            # 5-minute setup guide
└── PLUGIN.md                # This file
```

## Component Integration

### 1. Plugin Manifest (`.claude-plugin/plugin.json`)

The manifest ties everything together:

```json
{
  "name": "ebay-listing-automation",
  "version": "1.0.0",
  "description": "Automate eBay listing with AI",
  "mcpServers": {
    "ebay": {
      "command": "bun",
      "args": ["run", "${CLAUDE_PLUGIN_ROOT}/src/mcp-server/index.ts"],
      "env": {
        "EBAY_ENV": "${EBAY_ENV:-sandbox}"
      }
    }
  },
  "hooks": "./hooks/hooks.json"
}
```

**What it does**:
- Registers the MCP server (stdio transport via Bun)
- Points to hooks configuration
- Uses `${CLAUDE_PLUGIN_ROOT}` for portable paths
- Auto-loads when plugin is enabled

### 2. Specialized Agents

Four agents handle different aspects of eBay selling:

**Listing Creator** - Complete workflow automation
- Analyzes photos
- Researches pricing
- Generates listings
- Publishes to eBay

**Price Researcher** - Market intelligence
- Visual search for similar items
- Keyword-based price research
- Competitive pricing strategies
- Condition-based adjustments

**Image Analyzer** - Product identification
- Brand/model recognition
- Condition assessment
- Flaw documentation
- Authenticity checking

**Fulfillment Manager** - Post-sale automation
- Order processing
- Shipping label generation
- Tracking updates
- Buyer feedback

### 3. Slash Commands

Nine commands provide manual control:

| Command | Purpose | Agent Alternative |
|---------|---------|-------------------|
| `/ebay-auth` | OAuth setup | N/A (one-time) |
| `/ebay-analyze` | Image analysis | Image Analyzer |
| `/ebay-draft` | Create draft | Listing Creator |
| `/ebay-publish` | Go live | Listing Creator |
| `/ebay-orders` | View orders | Fulfillment Manager |
| `/ebay-ship` | Process shipping | Fulfillment Manager |
| `/ebay-feedback` | Leave feedback | Fulfillment Manager |
| `/ebay-policies` | View policies | N/A (informational) |
| `/ebay-status` | Health check | N/A (diagnostic) |

### 4. Automation Hooks

Hooks provide workflow automation:

**SessionStart**
- Verifies eBay MCP connection
- Checks authentication status
- Reports environment (sandbox/production)

**PostToolUse** (after tool execution)
- Logs listing activity
- Notifies when listings go live
- Reminds about packaging steps

**UserPromptSubmit** (on user input)
- Suggests workflow improvements
- Hints at available agents
- Contextual tips

### 5. MCP Server

The MCP server exposes 10 eBay API tools:

**Inventory Management**
- `ebay_create_inventory_item` - Create/update inventory
- `ebay_get_inventory_item` - Retrieve item details
- `ebay_delete_inventory_item` - Remove item

**Offer Management**
- `ebay_create_offer` - Create listing draft
- `ebay_publish_offer` - Make listing live
- `ebay_withdraw_offer` - End listing

**Search & Research**
- `ebay_search_by_image` - Visual similarity search
- `ebay_search_by_keyword` - Text-based search

**Order Fulfillment**
- `ebay_get_orders` - Fetch order list
- `ebay_get_order` - Order details
- `ebay_create_shipping_fulfillment` - Add tracking

**Policy Management**
- `ebay_get_policies` - Retrieve seller policies

**Feedback**
- `ebay_leave_feedback` - Submit buyer feedback

## Data Flow

### Listing Creation Flow

```
User: "List these Nike shoes"
    ↓
Claude: Detects listing intent
    ↓
Plugin: Invokes Listing Creator agent
    ↓
Agent: 1. Reads images from folder
       2. Uses Image Analyzer capabilities
       3. Calls ebay_search_by_image (MCP tool)
       4. Calls ebay_search_by_keyword (MCP tool)
       5. Analyzes pricing data
       6. Generates listing content
       7. Calls ebay_create_inventory_item (MCP tool)
       8. Calls ebay_create_offer (MCP tool)
    ↓
Hook: PostToolUse fires → logs activity
    ↓
Agent: Asks user for approval
    ↓
User: "Publish it"
    ↓
Agent: Calls ebay_publish_offer (MCP tool)
    ↓
Hook: PostToolUse fires → notifies + reminds to package
    ↓
Complete!
```

### Order Fulfillment Flow

```
User: "Check my orders"
    ↓
Plugin: Invokes Fulfillment Manager agent
    ↓
Agent: Calls ebay_get_orders (MCP tool)
    ↓
Agent: Displays orders needing shipment
    ↓
User: "Ship order #12345 with tracking ABC123"
    ↓
Agent: Calls ebay_create_shipping_fulfillment (MCP tool)
    ↓
Hook: PostToolUse fires → logs activity
    ↓
Agent: Confirms shipment uploaded
    ↓
Complete!
```

## Installation & Loading

### As Plugin

```bash
# Install to ~/.claude/plugins/
cd ~/.claude/plugins/
git clone <repo> ebay-listing-automation
cd ebay-listing-automation
bun install
cp .env.example .env.local
# Edit .env.local with credentials
bun run auth
# Restart Claude Code
```

**Claude Code automatically**:
1. Discovers plugin via `.claude-plugin/plugin.json`
2. Registers commands from `commands/`
3. Loads agents from `agents/`
4. Starts MCP server via config
5. Enables hooks from `hooks/hooks.json`

### As Local Development

```bash
# In project directory
bun install
cp .env.example .env.local
bun run auth

# Manually add MCP server
claude mcp add --transport stdio ebay -- \
  bun run src/mcp-server/index.ts
```

## Environment Variables

### Plugin Uses

- `${CLAUDE_PLUGIN_ROOT}` - Absolute path to plugin directory
- `${EBAY_ENV}` - Sandbox or production (default: sandbox)

### User Provides

In `.env.local` or `.env.production.local`:
```bash
EBAY_API_CLIENT=your-client-id
EBAY_API_SECRET=your-client-secret
EBAY_DEV_ID=your-dev-id
EBAY_REFRESH_TOKEN=your-refresh-token
EBAY_ENV=sandbox  # or production
```

## Command Namespacing

Plugin commands can be invoked as:

1. **Short form** (if no conflicts)
   ```bash
   /ebay-analyze
   /ebay-draft
   ```

2. **Full namespace** (always works)
   ```bash
   /ebay-listing-automation:ebay-analyze
   /ebay-listing-automation:ebay-draft
   ```

Claude automatically resolves to short form when possible.

## Agent Invocation

### Automatic (Proactive)

Claude invokes agents based on context:

- "List these shoes" → Listing Creator
- "What price should I use?" → Price Researcher
- "What is this?" → Image Analyzer
- "Ship my orders" → Fulfillment Manager

### Manual

User explicitly requests:
```bash
/agents
# Select from list
# Or reference by name in prompt
"Use the Listing Creator agent to process items/nike-jordan-1"
```

## Hook Execution

Hooks run automatically on events:

**SessionStart** → Every time Claude Code starts
**PostToolUse** → After any MCP tool is called
**UserPromptSubmit** → When user sends a message

Scripts receive environment variables:
- `$TOOL_NAME` - Name of tool that was used
- `$CLAUDE_PLUGIN_ROOT` - Plugin directory
- `$EBAY_ENV` - Current environment

## Development Tips

### Testing the Plugin

```bash
# Start Claude Code with debug output
claude --debug

# Check plugin loaded
/help
# Should see ebay-* commands

# Check agents loaded
/agents
# Should see eBay agents

# Check MCP server
/mcp
# Should see "ebay" server
```

### Modifying Components

**Add a new command**:
1. Create `commands/new-command.md`
2. Restart Claude Code
3. Test with `/new-command`

**Add a new agent**:
1. Create `agents/new-agent.md` with frontmatter
2. Restart Claude Code
3. Check with `/agents`

**Add a new hook**:
1. Edit `hooks/hooks.json`
2. Create script in `scripts/`
3. Make executable: `chmod +x scripts/new-script.sh`
4. Restart Claude Code

**Modify MCP tools**:
1. Edit `src/mcp-server/index.ts`
2. Rebuild: `bun run build`
3. Restart Claude Code

### Debugging

```bash
# Check plugin manifest
cat .claude-plugin/plugin.json | jq .

# Check MCP server logs
# (stdout goes to Claude Code)

# Check hook execution
# Add `set -x` to shell scripts for trace

# Test authentication
/ebay-status
```

## Distribution

### Via Git

```bash
# Users install with:
cd ~/.claude/plugins/
git clone https://github.com/your-username/ebay-mcp.git ebay-listing-automation
cd ebay-listing-automation
bun install
```

### Via Plugin Marketplace

Create a marketplace entry:
```json
{
  "plugins": [
    {
      "name": "ebay-listing-automation",
      "repository": "https://github.com/your-username/ebay-mcp.git",
      "description": "Automate eBay listing with AI",
      "version": "1.0.0"
    }
  ]
}
```

Users install with:
```bash
claude plugin add marketplace-url ebay-listing-automation
```

## Versioning

Follow semantic versioning in `plugin.json`:

- **1.0.0** - Initial release
- **1.1.0** - New features (backward compatible)
- **1.0.1** - Bug fixes
- **2.0.0** - Breaking changes

## Security Considerations

### Tokens & Credentials
- Never commit `.env.local` or `.env.production.local`
- `.gitignore` protects sensitive files
- Tokens stored locally in `.ebay-tokens.json`
- Auto-refresh every 2 hours

### Hook Scripts
- Scripts run with user permissions
- No network access from hooks (by design)
- Validate inputs in scripts
- Use `set -euo pipefail` for safety

### MCP Server
- Stdio transport (no network exposure)
- Runs as user process
- No persistent storage of credentials
- Environment-based configuration

## Performance

### Plugin Loading
- ~100ms plugin discovery
- ~200ms MCP server startup
- ~50ms per command registration
- Total: <500ms overhead

### MCP Operations
- Token refresh: ~500ms
- API calls: 200-1000ms (depends on eBay)
- Image encoding: ~100ms per image
- Total per listing: 2-5 seconds

### Optimization Tips
- Batch image analysis
- Cache pricing data
- Reuse token for multiple calls
- Parallel API calls when possible

## Maintenance

### Regular Updates
- Update eBay API client for new endpoints
- Refresh OAuth tokens (18-month expiry)
- Update dependencies: `bun update`
- Test with latest Claude Code versions

### Monitoring
- Check `logs/listing-activity.log`
- Monitor API rate limits
- Watch for authentication errors
- Track listing success rates

---

**Plugin Architecture Design**: Maximizes Claude Code's capabilities while maintaining clean separation of concerns and ease of maintenance.
