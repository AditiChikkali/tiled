// what tokens look like
export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  expires_in: number; // seconds until access token expires
  refresh_token_expires_in: number;
  token_type: 'bearer';
}

//what each auth provider looks like
export interface AuthProvider {
  provider: string; // e.g., "toy", "orcid"
  mode: 'internal' | 'external';
  links: {
    auth_endpoint: string;
  };
  confirmation_message?: string;
}

// overall auth config from backend
export interface AuthConfig {
  required: boolean;
  providers: AuthProvider[];
  links: {
    whoami: string;
    apikey: string;
    refresh_session: string;
    revoke_session: string;
    logout: string;
  };
}

// what user info looks like
export interface User {
  id: string;
  type: string;
  attributes?: {
    uuid?: string;
    identities?: any[];
  };
}

//this apps auth state
export interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: User | null;
  tokens: AuthTokens | null;
  error: string | null;
}