#!/usr/bin/env bash
# eBay Listing Automation Plugin - Installation Validator
# Checks that all required files and components are present

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PLUGIN_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

echo "🔍 eBay Plugin Installation Validator"
echo "======================================"
echo ""
echo "Plugin Root: $PLUGIN_ROOT"
echo ""

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

ERRORS=0
WARNINGS=0

# Check function
check_exists() {
    local path="$1"
    local name="$2"
    local required="$3"

    if [ -e "$path" ]; then
        echo -e "${GREEN}✓${NC} $name"
        return 0
    else
        if [ "$required" = "true" ]; then
            echo -e "${RED}✗${NC} $name (REQUIRED)"
            ((ERRORS++))
        else
            echo -e "${YELLOW}⚠${NC} $name (optional)"
            ((WARNINGS++))
        fi
        return 1
    fi
}

echo "📁 Core Files"
echo "-------------"
check_exists "$PLUGIN_ROOT/.claude-plugin/plugin.json" "plugin.json" true
check_exists "$PLUGIN_ROOT/.claude-plugin/marketplace.json" "marketplace.json" true
check_exists "$PLUGIN_ROOT/package.json" "package.json" true
check_exists "$PLUGIN_ROOT/README.md" "README.md" true
check_exists "$PLUGIN_ROOT/CLAUDE.md" "CLAUDE.md" false
echo ""

echo "📝 Commands (10 expected)"
echo "-------------------------"
check_exists "$PLUGIN_ROOT/commands/ebay-auth.md" "ebay-auth command" true
check_exists "$PLUGIN_ROOT/commands/ebay-analyze.md" "ebay-analyze command" true
check_exists "$PLUGIN_ROOT/commands/ebay-draft.md" "ebay-draft command" true
check_exists "$PLUGIN_ROOT/commands/ebay-publish.md" "ebay-publish command" true
check_exists "$PLUGIN_ROOT/commands/ebay-orders.md" "ebay-orders command" true
check_exists "$PLUGIN_ROOT/commands/ebay-ship.md" "ebay-ship command" true
check_exists "$PLUGIN_ROOT/commands/ebay-feedback.md" "ebay-feedback command" true
check_exists "$PLUGIN_ROOT/commands/ebay-policies.md" "ebay-policies command" true
check_exists "$PLUGIN_ROOT/commands/ebay-status.md" "ebay-status command" true
check_exists "$PLUGIN_ROOT/commands/ebay-fraud-analysis.md" "ebay-fraud-analysis command" true
echo ""

echo "🤖 Agents (5 expected)"
echo "----------------------"
check_exists "$PLUGIN_ROOT/agents/listing-creator.md" "Listing Creator agent" true
check_exists "$PLUGIN_ROOT/agents/price-researcher.md" "Price Researcher agent" true
check_exists "$PLUGIN_ROOT/agents/image-analyzer.md" "Image Analyzer agent" true
check_exists "$PLUGIN_ROOT/agents/fulfillment-manager.md" "Fulfillment Manager agent" true
check_exists "$PLUGIN_ROOT/agents/fraud-analyst.md" "Fraud Analyst agent" true
echo ""

echo "🪝 Hooks"
echo "--------"
check_exists "$PLUGIN_ROOT/hooks/hooks.json" "hooks.json" true
check_exists "$PLUGIN_ROOT/scripts/check-ebay-connection.sh" "check-ebay-connection.sh" false
check_exists "$PLUGIN_ROOT/scripts/log-listing-activity.sh" "log-listing-activity.sh" false
check_exists "$PLUGIN_ROOT/scripts/notify-listing-published.sh" "notify-listing-published.sh" false
check_exists "$PLUGIN_ROOT/scripts/suggest-workflow.sh" "suggest-workflow.sh" false
echo ""

echo "🔧 MCP Server"
echo "-------------"
check_exists "$PLUGIN_ROOT/src/mcp-server/index.ts" "MCP server entry point" true
check_exists "$PLUGIN_ROOT/src/lib/ebay-client.ts" "eBay API client" true
check_exists "$PLUGIN_ROOT/src/scripts/auth.ts" "OAuth authentication script" true
check_exists "$PLUGIN_ROOT/node_modules" "Dependencies installed" true
echo ""

echo "📄 Configuration"
echo "----------------"
check_exists "$PLUGIN_ROOT/.env.example" ".env.example" true

if check_exists "$PLUGIN_ROOT/.env.local" ".env.local" false; then
    echo "   ℹ️  Environment configured"
else
    echo "   ℹ️  Run: cp .env.example .env.local"
fi

if check_exists "$PLUGIN_ROOT/.ebay-tokens.json" ".ebay-tokens.json" false; then
    echo "   ℹ️  OAuth tokens present"
else
    echo "   ℹ️  Run: bun run auth or /ebay-auth"
fi
echo ""

# Validate JSON files
echo "✅ JSON Validation"
echo "------------------"

if command -v jq &> /dev/null; then
    if jq empty "$PLUGIN_ROOT/.claude-plugin/plugin.json" 2>/dev/null; then
        echo -e "${GREEN}✓${NC} plugin.json is valid JSON"
    else
        echo -e "${RED}✗${NC} plugin.json is invalid JSON"
        ((ERRORS++))
    fi

    if jq empty "$PLUGIN_ROOT/.claude-plugin/marketplace.json" 2>/dev/null; then
        echo -e "${GREEN}✓${NC} marketplace.json is valid JSON"
    else
        echo -e "${RED}✗${NC} marketplace.json is invalid JSON"
        ((ERRORS++))
    fi

    if jq empty "$PLUGIN_ROOT/hooks/hooks.json" 2>/dev/null; then
        echo -e "${GREEN}✓${NC} hooks.json is valid JSON"
    else
        echo -e "${RED}✗${NC} hooks.json is invalid JSON"
        ((ERRORS++))
    fi
else
    echo -e "${YELLOW}⚠${NC} jq not installed - skipping JSON validation"
    ((WARNINGS++))
fi
echo ""

# Check Bun
echo "🔨 Runtime"
echo "----------"
if command -v bun &> /dev/null; then
    BUN_VERSION=$(bun --version)
    echo -e "${GREEN}✓${NC} Bun installed (v$BUN_VERSION)"
else
    echo -e "${RED}✗${NC} Bun not installed (REQUIRED)"
    echo "   Install: curl -fsSL https://bun.sh/install | bash"
    ((ERRORS++))
fi
echo ""

# Summary
echo "📊 Summary"
echo "----------"
if [ $ERRORS -eq 0 ]; then
    echo -e "${GREEN}✓ All required components present${NC}"
    if [ $WARNINGS -eq 0 ]; then
        echo -e "${GREEN}✓ No warnings${NC}"
    else
        echo -e "${YELLOW}⚠ $WARNINGS warning(s)${NC}"
    fi
    echo ""
    echo "✅ Plugin is ready for installation!"
    echo ""
    echo "Next steps:"
    echo "1. Configure .env.local with eBay credentials"
    echo "2. Run: bun run auth"
    echo "3. Install plugin in Claude Code:"
    echo "   /plugin marketplace add $PLUGIN_ROOT"
    echo "   /plugin install ebay-listing-automation@ebay-tools"
    exit 0
else
    echo -e "${RED}✗ $ERRORS error(s) found${NC}"
    if [ $WARNINGS -gt 0 ]; then
        echo -e "${YELLOW}⚠ $WARNINGS warning(s)${NC}"
    fi
    echo ""
    echo "❌ Plugin has issues that must be resolved"
    exit 1
fi
