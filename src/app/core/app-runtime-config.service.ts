import { Injectable } from '@angular/core';

export interface AppRuntimeConfig {
  apiBaseUrl: string;
}

@Injectable({ providedIn: 'root' })
export class AppRuntimeConfigService {
  private config: AppRuntimeConfig = {
    apiBaseUrl: '/api/v1',
  };

  async load(): Promise<void> {
    try {
      const response = await fetch('/config.json', { cache: 'no-store' });
      if (!response.ok) {
        return;
      }
      const parsed = (await response.json()) as Partial<AppRuntimeConfig>;
      if (typeof parsed.apiBaseUrl === 'string' && parsed.apiBaseUrl.trim().length > 0) {
        this.config = {
          apiBaseUrl: parsed.apiBaseUrl.trim().replace(/\/+$/, ''),
        };
      }
    } catch {
      // Fallback to '/api/v1' when /config.json is absent (unit tests, Pact, dev proxy)
    }
  }

  get apiBaseUrl(): string {
    return this.config.apiBaseUrl;
  }
}
