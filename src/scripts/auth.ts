#!/usr/bin/env bun
/**
 * eBay OAuth Authentication Script
 * Handles one-time authentication to get refresh token
 */

import { TokenManager } from '../lib/token-manager';
import type { EbayConfig } from '../types/ebay';
import { existsSync, chmodSync } from 'fs';
import { randomBytes } from 'crypto';
import { resolve, dirname } from 'path';

const REDIRECT_URI = process.env.EBAY_REDIRECT_URI || 'http://localhost:5732/callback';
const PORT = parseInt(process.env.EBAY_AUTH_PORT || '5732', 10);

// Load environment config
const ENV = (Bun.argv[2] || process.env.EBAY_ENV || 'sandbox') as 'sandbox' | 'production';

// Load the correct env file for the target environment
const PROJECT_ROOT = resolve(dirname(new URL(import.meta.url).pathname), '../..');
const envFile = ENV === 'production' ? '.env.production.local' : '.env.local';
const envPath = resolve(PROJECT_ROOT, envFile);
if (existsSync(envPath)) {
  const content = await Bun.file(envPath).text();
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    process.env[key] = val;  // Override with target env
  }
  console.log(`Loaded credentials from ${envFile}`);
}

console.log(`\n🔐 eBay OAuth Authentication (${ENV})\n`);

const config: EbayConfig = {
  clientId: process.env.EBAY_API_CLIENT || '',
  clientSecret: process.env.EBAY_API_SECRET || '',
  environment: ENV,
};

if (!config.clientId || !config.clientSecret) {
  console.error('❌ Error: Missing eBay credentials');
  console.error(`\nPlease set these environment variables in .env.${ENV === 'production' ? 'production.' : ''}local:`);
  console.error('- EBAY_API_CLIENT');
  console.error('- EBAY_API_SECRET');
  console.error('- EBAY_DEV_ID\n');
  process.exit(1);
}

const tokenManager = new TokenManager(config);

// Random value tied to this login attempt. eBay sends it back, and a callback
// without the same value is rejected, so nobody else can complete the login.
const OAUTH_STATE = randomBytes(32).toString('hex');

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!
  );
}

// Tailscale Funnel exposes the callback to the internet. Track whether we
// opened it so it is always closed again when this script ends.
let funnelOpened = false;
function closeFunnel(): void {
  if (!funnelOpened) return;
  funnelOpened = false;
  try {
    Bun.spawnSync(['tailscale', 'funnel', '--https=443', '--set-path=/callback', 'off']);
    console.log('🔒 Tailscale Funnel for /callback turned off');
  } catch {
    console.warn('⚠️  Could not turn off Tailscale Funnel. Run: tailscale funnel --https=443 --set-path=/callback off');
  }
}
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    closeFunnel();
    process.exit(130);
  });
}
process.on('exit', closeFunnel);

// Create temporary web server to receive OAuth callback
const server = Bun.serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);

    // Root page - redirect to eBay auth
    if (url.pathname === '/') {
      const authUrl = tokenManager.getAuthUrl(REDIRECT_URI, OAUTH_STATE);
      console.log(`\n🌐 Opening authorization page in your browser...\n`);
      console.log(`If the browser doesn't open automatically, visit:\n${authUrl}\n`);

      // Try to open browser (works on macOS)
      try {
        await Bun.spawn(['open', authUrl]);
      } catch {
        console.log('(Could not open browser automatically)\n');
      }

      return new Response('Redirecting to eBay...', {
        status: 302,
        headers: { Location: authUrl },
      });
    }

    // OAuth callback
    if (url.pathname === '/callback') {
      const code = url.searchParams.get('code');
      const error = url.searchParams.get('error');
      const state = url.searchParams.get('state');

      if (state !== OAUTH_STATE) {
        console.error('\n❌ Rejected callback: state does not match this login attempt\n');
        return new Response('<h1>Error</h1><p>Invalid or missing state. Start the login again.</p>', {
          status: 400,
          headers: { 'Content-Type': 'text/html' },
        });
      }

      if (error) {
        console.error(`\n❌ Authorization failed: ${error}\n`);
        return new Response(`<h1>Authorization Failed</h1><p>${escapeHtml(error)}</p><p>You can close this window.</p>`, {
          headers: { 'Content-Type': 'text/html' },
        });
      }

      if (!code) {
        console.error('\n❌ No authorization code received\n');
        return new Response('<h1>Error</h1><p>No authorization code received</p>', {
          headers: { 'Content-Type': 'text/html' },
        });
      }

      try {
        // Exchange code for tokens
        console.log('🔄 Exchanging authorization code for tokens...\n');
        const tokens = await tokenManager.exchangeAuthCode(code, REDIRECT_URI);

        // Save refresh token to .env file
        const envFile = envPath;
        const envContent = existsSync(envFile) ? await Bun.file(envFile).text() : '';

        // Update or add EBAY_REFRESH_TOKEN
        let newContent: string;
        if (envContent.includes('EBAY_REFRESH_TOKEN=')) {
          newContent = envContent.replace(
            /EBAY_REFRESH_TOKEN=.*/,
            `EBAY_REFRESH_TOKEN=${tokens.refresh_token}`
          );
        } else {
          newContent = envContent + `\nEBAY_REFRESH_TOKEN=${tokens.refresh_token}\n`;
        }

        await Bun.write(envFile, newContent);
        chmodSync(envFile, 0o600); // readable by your user account only

        console.log('✅ Authorization successful!\n');
        console.log(`💾 Refresh token saved to ${envFile}`);
        console.log(`🎉 Token expires in: ${Math.floor(tokens.expires_in / 3600)} hours`);
        console.log(`\n🔄 Refresh token valid for: 18 months`);
        console.log(`\nYou can now close this window and the terminal.\n`);

        // Shutdown server after success
        setTimeout(() => {
          server.stop();
          closeFunnel();
          process.exit(0);
        }, 2000);

        return new Response(
          `
          <html>
            <head><title>eBay Authentication Successful</title></head>
            <body style="font-family: system-ui; max-width: 600px; margin: 100px auto; text-align: center;">
              <h1>✅ Authentication Successful!</h1>
              <p>Your eBay refresh token has been saved.</p>
              <p>You can now close this window and use the eBay MCP server.</p>
              <p style="color: #666; font-size: 0.9em;">This window will close automatically in 2 seconds...</p>
            </body>
          </html>
        `,
          {
            headers: { 'Content-Type': 'text/html' },
          }
        );
      } catch (error: any) {
        console.error(`\n❌ Error exchanging code: ${error.message}\n`);
        return new Response(
          `<h1>Authentication Error</h1><p>${escapeHtml(String(error.message))}</p>`,
          {
            headers: { 'Content-Type': 'text/html' },
          }
        );
      }
    }

    return new Response('Not Found', { status: 404 });
  },
});

const actualPort = server.port;

console.log(`🌐 Local auth server started on http://localhost:${actualPort}`);

// Update Tailscale Funnel
console.log(`📝 Setting up Tailscale Funnel...`);
try {
  const proc = Bun.spawn([
    'tailscale',
    'funnel',
    '--bg',
    '--https',
    '443',
    '--set-path=/callback',
    `http://localhost:${actualPort}/callback`
  ]);
  if ((await proc.exited) !== 0) throw new Error('tailscale funnel failed');
  funnelOpened = true;
  console.log(`✅ Tailscale Funnel configured: ${REDIRECT_URI}\n`);
} catch (error) {
  console.warn(`⚠️  Could not configure Tailscale Funnel automatically.`);
  console.warn(`   Run this on your MacBook Air:`);
  console.warn(`   tailscale funnel --bg --https 443 --set-path=/callback http://localhost:${actualPort}/callback\n`);
}

console.log(`📝 Visit http://localhost:${actualPort} to start authentication`);
console.log(`\nOr manually visit the eBay auth page at:`);
console.log(tokenManager.getAuthUrl(REDIRECT_URI, OAUTH_STATE));
console.log(`\n⏳ Waiting for authorization...\n`);

// Keep process alive
await new Promise(() => {});
