import type { EbayConfig, EbayTokens, OAuthTokenResponse } from '../types/ebay';
import { chmodSync } from 'fs';
import { dirname, resolve } from 'path';

// Always keep the token cache in the project folder (it is gitignored there),
// not in whatever folder the server happens to be started from.
const PROJECT_ROOT = resolve(dirname(new URL(import.meta.url).pathname), '../..');
const TOKEN_CACHE_FILE = resolve(PROJECT_ROOT, '.ebay-tokens.json');

async function writePrivate(path: string, content: string): Promise<void> {
  await Bun.write(path, content);
  chmodSync(path, 0o600); // readable by your user account only
}
const TOKEN_BUFFER_MS = 5 * 60 * 1000; // Refresh 5 minutes before expiry

export class TokenManager {
  private config: EbayConfig;
  private tokenUrl: string;

  constructor(config: EbayConfig) {
    this.config = config;
    this.tokenUrl =
      config.environment === 'production'
        ? 'https://api.ebay.com/identity/v1/oauth2/token'
        : 'https://api.sandbox.ebay.com/identity/v1/oauth2/token';
  }

  /**
   * Get a valid access token, refreshing if necessary
   */
  async getAccessToken(): Promise<string> {
    // Try to load cached token
    const cached = await this.loadCachedToken();

    if (cached && this.isTokenValid(cached)) {
      return cached.accessToken;
    }

    // Token expired or doesn't exist, refresh it
    if (!this.config.refreshToken) {
      throw new Error('No refresh token available. Run /ebay-auth to authenticate.');
    }

    const newToken = await this.refreshAccessToken();
    await this.saveCachedToken(newToken);
    return newToken.accessToken;
  }

  /**
   * Exchange authorization code for tokens (initial auth)
   */
  async exchangeAuthCode(code: string, redirectUri: string): Promise<OAuthTokenResponse> {
    const credentials = btoa(`${this.config.clientId}:${this.config.clientSecret}`);

    const response = await fetch(this.tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${credentials}`,
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to exchange auth code: ${error}`);
    }

    return response.json();
  }

  /**
   * Refresh the access token using refresh token
   */
  private async refreshAccessToken(): Promise<EbayTokens> {
    const credentials = btoa(`${this.config.clientId}:${this.config.clientSecret}`);

    const response = await fetch(this.tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${credentials}`,
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: this.config.refreshToken!,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to refresh token: ${error}`);
    }

    const data: OAuthTokenResponse = await response.json();

    return {
      accessToken: data.access_token,
      expiresAt: Date.now() + data.expires_in * 1000,
      environment: this.config.environment,
    };
  }

  /**
   * Get authorization URL for user consent
   */
  getAuthUrl(redirectUri: string, state?: string): string {
    const baseUrl =
      this.config.environment === 'production'
        ? 'https://auth.ebay.com/oauth2/authorize'
        : 'https://auth.sandbox.ebay.com/oauth2/authorize';

    const params = new URLSearchParams({
      client_id: this.config.clientId,
      response_type: 'code',
      redirect_uri: redirectUri,
      scope: 'https://api.ebay.com/oauth/api_scope https://api.ebay.com/oauth/api_scope/sell.inventory https://api.ebay.com/oauth/api_scope/sell.fulfillment https://api.ebay.com/oauth/api_scope/sell.marketing https://api.ebay.com/oauth/api_scope/sell.account',
    });

    if (state) {
      params.set('state', state);
    }

    return `${baseUrl}?${params.toString()}`;
  }

  /**
   * Check if cached token is still valid
   */
  private isTokenValid(token: EbayTokens): boolean {
    return token.expiresAt > Date.now() + TOKEN_BUFFER_MS;
  }

  /**
   * Load cached token from file
   */
  private async loadCachedToken(): Promise<EbayTokens | null> {
    try {
      const file = Bun.file(TOKEN_CACHE_FILE);
      if (!(await file.exists())) {
        return null;
      }

      const data = await file.json();

      // Verify it's for the same environment
      if (data.environment !== this.config.environment) {
        return null;
      }

      return data as EbayTokens;
    } catch (error) {
      console.error('Failed to load cached token:', error);
      return null;
    }
  }

  /**
   * Save token to cache file
   */
  private async saveCachedToken(tokens: EbayTokens): Promise<void> {
    try {
      await writePrivate(TOKEN_CACHE_FILE, JSON.stringify(tokens, null, 2));
    } catch (error) {
      console.error('Failed to save cached token:', error);
    }
  }

  /**
   * Clear cached token
   */
  async clearCache(): Promise<void> {
    try {
      await writePrivate(TOKEN_CACHE_FILE, '{}');
    } catch (error) {
      console.error('Failed to clear token cache:', error);
    }
  }
}
