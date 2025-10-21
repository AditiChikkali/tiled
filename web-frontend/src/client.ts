// src/client.ts
import axios from "axios";
import { components } from "./openapi_schemas";
import { tokenManager } from "./auth/tokenManager";
import { authService } from "./auth/authService";

const axiosInstance = axios.create({
  
});

// Request Interceptor - Add auth token to all requests
axiosInstance.interceptors.request.use(
  (config) => {
    const tokens = tokenManager.getTokens();
    
    if (tokens?.access_token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${tokens.access_token}`;
      console.log(' Added auth token to request:', config.url);
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor - Handle 401 and auto-refresh tokens
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      
      console.log('Got 401, token refresh...');

      try {
        const tokens = tokenManager.getTokens();
        
        if (!tokens?.refresh_token) {
          throw new Error('No refresh token available');
        }

        const newTokens = await authService.refreshSession(tokens.refresh_token);
        tokenManager.saveTokens(newTokens);
        
        console.log('Token refreshed, retrying request');

        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${newTokens.access_token}`;
        return axiosInstance(originalRequest);
      } catch (refreshError) {
        console.error('Token refresh failed:', refreshError);
        tokenManager.clearTokens();
        
        // Optionally redirect to login
        window.location.href = '/ui/login';
        
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// API Functions
export const search = async (
  apiURL: string,
  segments: string[],
  signal: AbortSignal,
  fields: string[] = [],
  selectMetadata: string | null = null,
  pageOffset: number = 0,
  pageLimit: number = 100,
): Promise<any> => {  // Use 'any' for now to avoid TypeScript errors
  let url = `${apiURL}/search/${segments.join("/")}?page[offset]=${pageOffset}&page[limit]=${pageLimit}`;
  
  if (fields.length > 0) {
    url += `&fields=${fields.join("&fields=")}`;
  }
  
  if (selectMetadata !== null) {
    url += `&select_metadata=${selectMetadata}`;
  }
  
  try {
    const response = await axiosInstance.get(url, { signal: signal as any });
    return response.data;
  } catch (error) {
    console.error('Search error:', error);
    throw error;
  }
};

export const metadata = async (
  apiURL: string,
  segments: string[],
  signal: AbortSignal,
  fields: string[] = [],
): Promise<any> => {  // Use 'any' for now to avoid TypeScript errors
  let url = `${apiURL}/metadata/${segments.join("/")}`;
  
  if (fields.length > 0) {
    url += `?fields=${fields.join("&fields=")}`;
  }
  
  try {
    const response = await axiosInstance.get(url, { signal });
    return response.data;
  } catch (error) {
    console.error('Metadata error:', error);
    throw error;
  }
};

export const about = async (): Promise<any> => {
  try {
    const response = await axiosInstance.get("/api/v1/");
    return response.data;
  } catch (error) {
    console.error('About error:', error);
    throw error;
  }
};

export { axiosInstance };