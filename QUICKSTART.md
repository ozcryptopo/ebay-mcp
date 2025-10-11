# Quick Start Guide

Get started with eBay listing automation in 5 minutes!

## Prerequisites

- ✅ Bun installed
- ✅ eBay Developer account ([sign up here](https://developer.ebay.com/))
- ✅ eBay seller account

## Setup Steps

### 1. Install Dependencies (30 seconds)

```bash
bun install
```

### 2. Get eBay Credentials (2 minutes)

1. Go to https://developer.ebay.com/my/keys
2. Create a new Keyset (sandbox)
3. Copy these values:
   - **App ID (Client ID)** → `EBAY_API_CLIENT`
   - **Cert ID (Client Secret)** → `EBAY_API_SECRET`
   - **Dev ID** → `EBAY_DEV_ID`

### 3. Configure Environment (30 seconds)

```bash
# Copy example
cp .env.example .env.local

# Edit .env.local with your credentials
# EBAY_API_CLIENT=your-app-id
# EBAY_API_SECRET=your-cert-id
# EBAY_DEV_ID=your-dev-id
```

### 4. Authenticate (1 minute)

```bash
bun run auth
```

This opens your browser. Click "Agree" to authorize the app.
Your refresh token will be saved automatically.

### 5. Restart Claude Code

```bash
# Exit and restart Claude Code
# Or just restart the session
```

Check MCP connection:
```bash
/mcp
```

You should see "ebay" listed as connected! ✅

### 6. Set Up Seller Policies (1 minute)

Visit [eBay Seller Hub](https://www.ebay.com/sh/policies) and create:

1. **Payment Policy** - How you accept payment
2. **Return Policy** - Your return terms (30-day recommended)
3. **Fulfillment Policy** - Free USPS Ground Shipping

Verify they're configured:
```bash
/ebay-policies
```

## Your First Listing

### 1. Organize Photos

```bash
mkdir -p items/test-item
# Copy your item photos to items/test-item/
```

### 2. Analyze the Item

In Claude Code:
```bash
/ebay-analyze items/test-item
```

Claude will:
- Identify brand, model, size
- Assess condition
- Find similar listings
- Suggest pricing

### 3. Create Draft Listing

```bash
/ebay-draft items/test-item
```

Claude generates an SEO-optimized listing and saves it as a draft.

### 4. Review and Publish

```bash
/ebay-publish [offer-id-from-previous-step]
```

Your listing is now LIVE on eBay! 🎉

## Sandbox vs Production

### Testing in Sandbox (Default)

- Use sandbox credentials
- Listings appear on https://sandbox.ebay.com
- No real transactions
- Perfect for testing

### Going Live (Production)

When ready for real listings:

1. Get production credentials from eBay
2. Add to `.env.production.local`
3. Authenticate for production:
   ```bash
   EBAY_ENV=production bun run auth
   ```
4. Use production mode:
   ```bash
   export EBAY_ENV=production
   ```

## Common Workflows

### Batch Processing Multiple Items

```bash
# Create folders for each item
items/
├── nike-jordan-1/
├── adidas-yeezy/
└── vintage-jacket/

# Process each one
/ebay-analyze items/nike-jordan-1
/ebay-draft items/nike-jordan-1

/ebay-analyze items/adidas-yeezy
/ebay-draft items/adidas-yeezy

# Review all drafts, then publish
/ebay-publish [offer-id-1]
/ebay-publish [offer-id-2]
```

### Managing Orders

```bash
# Check new orders
/ebay-orders

# Ship an order
/ebay-ship [order-id]

# Leave feedback after delivery
/ebay-feedback [item-id] [transaction-id]
```

## Pro Tips

### Photography
- 📸 Take 8-12 photos per item
- 🏷️ Include size tags and measurements
- ⚠️ Show any flaws clearly
- 🔍 Photograph authentication details

### Pricing
- 💰 Research similar active listings
- 📊 Leave 10-15% room for Best Offers
- 🎯 Start competitive, adjust based on views

### SEO
- ✍️ Use all 80 characters in titles
- 🔑 Include: Brand, Model, Size, Color, Condition
- 📝 Fill out ALL Item Specifics
- 🏷️ Add relevant keywords (vintage, limited, etc.)

### Organization
- 📁 Use descriptive folder names: `brand-model-colorway`
- 🔢 Number photos: `01_main.jpg`, `02_detail.jpg`
- 📦 Label boxes with item numbers after listing

## Troubleshooting

**"No refresh token available"**
→ Run `/ebay-auth`

**"Missing seller policies"**
→ Set up at https://www.ebay.com/sh/policies

**"Category ID required"**
→ Ask Claude to suggest based on item type

**MCP server not connecting**
→ Check `/mcp` and restart Claude Code

## Next Steps

1. ✅ Test with sandbox environment
2. ✅ Create a few test listings
3. ✅ Get comfortable with the workflow
4. ✅ Switch to production when ready
5. ✅ Start selling! 🚀

## Need Help?

Check the [full README](README.md) for detailed documentation.

---

**Happy Selling!** 🎉
