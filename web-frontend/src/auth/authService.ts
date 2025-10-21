
import { AuthConfig, AuthTokens, User } from './types';

//  this is your Tiled server URL
const API_BASE_URL = '';
const API_PREFIX = '/api/v1';
console.log(' Auth Service initialized with backend:', API_BASE_URL);
export const authService = {
  /**
   * Fetch authentication configuration from server
   * This tells us if auth is required and what providers are available
   */
  async getAuthConfig(): Promise<AuthConfig> {
    const response = await fetch(`${API_BASE_URL}${API_PREFIX}/`);
    console.log('Fetching from:', `${API_BASE_URL}${API_PREFIX}/`);
    if (!response.ok) {
      throw new Error('Failed to fetch auth configuration');
    }
    const data = await response.json();
    return data.authentication;
  },

  /**
   * Login with username/password (internal authentication)
   * Used for providers with mode: "internal"
   */
  async loginWithPassword(
    provider: string,
    username: string,
    password: string
  ): Promise<AuthTokens> {
    // The auth_endpoint is provided in the auth config
    const url = `${API_BASE_URL}${API_PREFIX}/auth/provider/${provider}/token`;
    
    // Send as form data (application/x-www-form-urlencoded)
    const formData = new URLSearchParams();
    formData.append('username', username);
    formData.append('password', password);

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData.toString(),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Login failed' }));
      throw new Error(error.detail || 'Invalid credentials');
    }

    return response.json();
  },

  /**
   * Get authorization URL for external OAuth providers
   * User will be redirected to this URL
   */
  getExternalAuthUrl(authConfig: AuthConfig, provider: string): string {
    const providerConfig = authConfig.providers.find(p => p.provider === provider);
    if (!providerConfig || providerConfig.mode !== 'external') {
      throw new Error(`Provider ${provider} not found or not external`);
    }
    return providerConfig.links.auth_endpoint;
  },

  /**
   * Refresh access token using refresh token
   * Called automatically when access token expires
   */
  async refreshSession(refreshToken: string): Promise<AuthTokens> {
    const response = await fetch(
      `${API_BASE_URL}${API_PREFIX}/auth/session/refresh`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
      }
    );

    if (!response.ok) {
      throw new Error('Failed to refresh session');
    }

    return response.json();
  },

  /**
   * Get current user information
   */
  async getCurrentUser(accessToken: string): Promise<User> {
    const response = await fetch(
      `${API_BASE_URL}${API_PREFIX}/auth/whoami`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error('Failed to get user info');
    }

    const data = await response.json();
    return data.data; // Tiled returns user in data.data
  },

  /**
   * Logout and revoke session
   */
  async logout(accessToken: string): Promise<void> {
    await fetch(`${API_BASE_URL}${API_PREFIX}/auth/logout`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
  },

  /**
   * Make an authenticated API request
   * Automatically includes the access token in headers
   */
  async authenticatedFetch(
    url: string,
    accessToken: string,
    options: RequestInit = {}
  ): Promise<Response> {
    return fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        Authorization: `Bearer ${accessToken}`,
      },
    });
  },
};