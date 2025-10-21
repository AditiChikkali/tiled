
import React, { useEffect, useState, useCallback, useRef } from 'react';
import { AuthContext } from './AuthContext';
import { authService } from './authService';
import { tokenManager } from './tokenManager';
import { AuthState, AuthConfig, AuthTokens, User } from './types';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AuthState>({
    isAuthenticated: false,
    isLoading: true,
    user: null,
    tokens: null,
    error: null,
  });

  const [authConfig, setAuthConfig] = useState<AuthConfig | null>(null);
  const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  /**
   * Schedule automatic token refresh before access token expires
   */
  const scheduleTokenRefresh = useCallback((tokens: AuthTokens) => {
    // Clear any existing timeout
    if (refreshTimeoutRef.current) {
      clearTimeout(refreshTimeoutRef.current);
    }

    // Calculate when to refresh (5 minutes before expiry, or half the lifetime)
    const bufferTime = Math.min(5 * 60 * 1000, (tokens.expires_in * 1000) / 2);
    const refreshIn = (tokens.expires_in * 1000) - bufferTime;

    console.log(`Scheduling token refresh in ${refreshIn / 1000} seconds`);

    refreshTimeoutRef.current = setTimeout(async () => {
      try {
        await refreshTokens();
      } catch (error) {
        console.error('Auto-refresh failed:', error);
        // If auto-refresh fails, user will need to log in again
        logout();
      }
    }, refreshIn);
  }, []);

  /**
   * Initialize authentication state on app load
   */
  useEffect(() => {
    const initAuth = async () => {
      try {
        // 1. Fetch auth configuration from server
        const config = await authService.getAuthConfig();
        setAuthConfig(config);

        // 2. Check if we have stored tokens
        const tokens = tokenManager.getTokens();
        
        if (!tokens) {
          // No tokens - user is not logged in
          setState(prev => ({
            ...prev,
            isLoading: false,
            isAuthenticated: false,
          }));
          return;
        }

        // 3. Check if access token is expired
        if (tokenManager.isAccessTokenExpired(tokens)) {
          console.log('Access token expired, refreshing...');
          try {
            // Try to refresh with refresh token
            const newTokens = await authService.refreshSession(tokens.refresh_token);
            tokenManager.saveTokens(newTokens);
            
            // Get user info with new token
            const user = await authService.getCurrentUser(newTokens.access_token);
            
            setState({
              isAuthenticated: true,
              isLoading: false,
              user,
              tokens: newTokens,
              error: null,
            });
            
            scheduleTokenRefresh(newTokens);
          } catch (error) {
            // Refresh failed - clear tokens and require new login
            console.error('Token refresh failed:', error);
            tokenManager.clearTokens();
            setState(prev => ({
              ...prev,
              isLoading: false,
              isAuthenticated: false,
            }));
          }
        } else {
          // Token is still valid
          const user = await authService.getCurrentUser(tokens.access_token);
          setState({
            isAuthenticated: true,
            isLoading: false,
            user,
            tokens,
            error: null,
          });
          
          scheduleTokenRefresh(tokens);
        }
      } catch (error) {
        console.error('Auth initialization failed:', error);
        setState(prev => ({
          ...prev,
          isLoading: false,
          error: 'Failed to initialize authentication',
        }));
      }
    };

    initAuth();

    // Cleanup timeout on unmount
    return () => {
      if (refreshTimeoutRef.current) {
        clearTimeout(refreshTimeoutRef.current);
      }
    };
  }, [scheduleTokenRefresh]);

  /**
   * Login with username/password (internal auth)
   */
  const login = async (provider: string, username: string, password: string) => {
    try {
      setState(prev => ({ ...prev, isLoading: true, error: null }));

      const tokens = await authService.loginWithPassword(provider, username, password);
      tokenManager.saveTokens(tokens);

      const user = await authService.getCurrentUser(tokens.access_token);

      setState({
        isAuthenticated: true,
        isLoading: false,
        user,
        tokens,
        error: null,
      });

      scheduleTokenRefresh(tokens);
    } catch (error: any) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error.message || 'Login failed',
      }));
      throw error;
    }
  };

  /**
   * Redirect to external OAuth provider
   */
  const loginWithExternal = (provider: string) => {
    if (!authConfig) {
      throw new Error('Auth config not loaded');
    }
    const authUrl = authService.getExternalAuthUrl(authConfig, provider);
    window.location.href = authUrl;
  };

  /**
   * Manually refresh tokens
   */
  const refreshTokens = async () => {
    if (!state.tokens) {
      throw new Error('No refresh token available');
    }

    try {
      const newTokens = await authService.refreshSession(state.tokens.refresh_token);
      tokenManager.saveTokens(newTokens);

      setState(prev => ({
        ...prev,
        tokens: newTokens,
      }));

      scheduleTokenRefresh(newTokens);
    } catch (error) {
      console.error('Token refresh failed:', error);
      throw error;
    }
  };

  /**
   * Logout user
   */
  const logout = async () => {
    try {
      if (state.tokens?.access_token) {
        await authService.logout(state.tokens.access_token);
      }
    } catch (error) {
      console.error('Logout request failed:', error);
    } finally {
      tokenManager.clearTokens();
      if (refreshTimeoutRef.current) {
        clearTimeout(refreshTimeoutRef.current);
      }
      setState({
        isAuthenticated: false,
        isLoading: false,
        user: null,
        tokens: null,
        error: null,
      });
    }
  };

  return (
    <AuthContext.Provider
      value={{
        ...state,
        login,
        loginWithExternal,
        logout,
        refreshTokens,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};