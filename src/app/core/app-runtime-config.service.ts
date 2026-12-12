import { Injectable } from '@angular/core';

export interface AppRuntimeConfig {
  apiBaseUrl: string;
}

interface RawRuntimeConfig {
  apiBaseUrl?: string;
  protocol?: string;
  subdomain?: string;
  domain?: string;
  basePath?: string;
}

@Injectable({ providedIn: 'root' })
export class AppRuntimeConfigService {
  private readonly STORAGE_KEY = 'ft_api_base_url';
  private config: AppRuntimeConfig = {
    apiBaseUrl: '/api/v1',
  };

  async load(): Promise<void> {
    if (typeof window !== 'undefined') {
      const queryApi = new URLSearchParams(window.location.search).get('api');
      if (queryApi && queryApi.trim().length > 0) {
        sessionStorage.setItem(this.STORAGE_KEY, queryApi.trim().replace(/\/+$/, ''));
      }
      const override = sessionStorage.getItem(this.STORAGE_KEY);
      if (override) {
        this.config = { apiBaseUrl: override };
        return;
      }
    }

    try {
      const response = await fetch('./config.json', { cache: 'no-store' });
      if (!response.ok) {
        return;
      }
      const parsed = (await response.json()) as RawRuntimeConfig;
      const resolvedUrl = this.resolveUrl(parsed);
      if (resolvedUrl) {
        this.config = { apiBaseUrl: resolvedUrl };
      }
    } catch {
      // Fallback to '/api/v1' when config.json is absent (unit tests, Pact, dev proxy)
    }
  }

  get apiBaseUrl(): string {
    return this.config.apiBaseUrl;
  }

  private resolveUrl(raw: RawRuntimeConfig): string | null {
    if (typeof raw.apiBaseUrl === 'string' && raw.apiBaseUrl.trim().length > 0) {
      return raw.apiBaseUrl.trim().replace(/\/+$/, '');
    }

    if (
      typeof raw.subdomain === 'string' &&
      raw.subdomain.trim().length > 0 &&
      typeof raw.domain === 'string' &&
      raw.domain.trim().length > 0
    ) {
      const protocol = (raw.protocol || 'https').trim();
      const subdomain = raw.subdomain.trim();
      const domain = raw.domain.trim();
      const basePath = (raw.basePath || '/api/v1').trim().replace(/\/+$/, '');
      const normalizedPath = basePath.startsWith('/') ? basePath : `/${basePath}`;
      return `${protocol}://${subdomain}.${domain}${normalizedPath}`;
    }

    return null;
  }
}
