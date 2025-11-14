# Production Environment Setup Guide

Follow these steps to enable and configure your production eBay environment.

## Step 1: Enable Your Production Keyset

1. Go to: https://developer.ebay.com/my/keys
2. Find your **Production** app: `seller-mcp`
3. You'll see: "Your Keyset is currently disabled"
4. Click **"apply for an exemption"** link
5. Fill out the exemption form:
   - **Purpose**: Personal listing automation for eBay store
   - **Use case**: Automating product listings for men's clothing and sneakers
   - **Data handling**: Only accessing own account data, not processing buyer deletion requests
6. Submit and wait for approval (usually 1-2 business days)

## Step 2: Get Your Production Credentials

Once your keyset is enabled:

1. Go to: https://developer.ebay.com/my/keys
2. Under **Production** > `seller-mcp`, note these values:
   - **App ID (Client ID)**: `JamesWas-sellermc-PROD-xxxxxxxxx-xxxxxxxx`
   - **Cert ID (Client Secret)**: `PROD-xxxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`
   - **Dev ID**: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`

## Step 3: Configure Production Environment

1. Open `.env.production.local` in your project
2. Add your production credentials:

```bash
# eBay Production Credentials
EBAY_API_CLIENT=JamesWas-sellermc-PROD-xxxxxxxxx-xxxxxxxx
EBAY_API_SECRET=PROD-xxxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
EBAY_DEV_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
EBAY_REFRESH_TOKEN=
```

## Step 4: Update Redirect URI

⚠️ **IMPORTANT**: Production requires a different redirect URI!

1. Go to: https://developer.ebay.com/my/auth
2. Click on your **Production** app
3. Under "OAuth redirect URIs", add:
   ```
   https://jamess-mac-mini.tail5b1923.ts.net/callback
   ```
4. Save the changes

## Step 5: Authenticate with Production

Run the authentication script with production environment:

```bash
EBAY_ENV=production bun run auth
```

This will:
- Open your browser to eBay's production authorization page
- Ask you to sign in with your **real eBay account** (jtothadub)
- Redirect back and save your production refresh token

## Step 6: Create Business Policies

Once authenticated, create your business policies:

```bash
EBAY_ENV=production bun run scripts/create-default-policies.ts
```

This will create:
- ✅ Fulfillment Policy: "Free USPS Ground Advantage"
- ✅ Payment Policy: "Immediate Payment Required"
- ✅ Return Policy: "30-Day Returns"

## Step 7: Test Production Connection

Verify everything works:

```bash
EBAY_ENV=production bun run scripts/test-policies.ts
```

Should show your newly created policies!

## Important Notes

### Production vs Sandbox

| Feature | Sandbox | Production |
|---------|---------|------------|
| Test environment | ✅ Yes | ❌ No - real listings |
| Business Policies | ❌ Limited | ✅ Full support |
| Fake buyers | ✅ Yes | ❌ Real buyers |
| Real transactions | ❌ No | ✅ Yes |
| Credit card charges | ❌ No | ✅ Yes |

### Safety Tips

⚠️ **Production uses your REAL eBay account!**

- Listings created will be **live on eBay**
- Buyers can **actually purchase** your items
- You'll receive **real payments**
- Always test in sandbox first when possible

### Environment Variable

The `EBAY_ENV` variable controls which environment to use:

```bash
# Sandbox (testing)
EBAY_ENV=sandbox

# Production (live)
EBAY_ENV=production
```

Default is `sandbox` if not specified.

## Troubleshooting

### "Invalid refresh token"
- Token expired or wrong environment
- Solution: Re-run authentication for the correct environment

### "403 Forbidden"
- Production keyset not enabled yet
- Missing OAuth scopes
- Solution: Wait for keyset approval, verify scopes

### "Redirect URI mismatch"
- Production redirect URI not configured
- Solution: Add redirect URI in developer portal

## Next Steps

After setup:

1. ✅ Create business policies (one time)
2. ✅ Test creating a draft listing
3. ✅ Publish your first item
4. ✅ Set up MCP plugin for Claude integration

---

**Questions?** Check the eBay Developer forums or file a support ticket at https://developer.ebay.com/support
