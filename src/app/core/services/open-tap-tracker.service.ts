import { Injectable, Optional } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { AppRuntimeConfigService } from '../app-runtime-config.service';

@Injectable({
  providedIn: 'root',
})
export class OpenTapTrackerService {
  private openTapIdsSubject = new BehaviorSubject<Set<string>>(new Set());
  public openTapIds$: Observable<Set<string>> = this.openTapIdsSubject.asObservable();

  constructor(@Optional() private runtimeConfig?: AppRuntimeConfigService) {
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => {
        if (this.hasOpenTaps()) {
          this.sendCloseBeacons();
        }
      });
    }
  }

  addTapId(id: string): void {
    const current = this.openTapIdsSubject.value;
    const updated = new Set(current);
    updated.add(id);
    this.openTapIdsSubject.next(updated);
  }

  removeTapId(id: string): void {
    const current = this.openTapIdsSubject.value;
    const updated = new Set(current);
    updated.delete(id);
    this.openTapIdsSubject.next(updated);
  }

  getOpenTapIds(): string[] {
    return Array.from(this.openTapIdsSubject.value);
  }

  hasOpenTaps(): boolean {
    return this.openTapIdsSubject.value.size > 0;
  }

  clear(): void {
    this.openTapIdsSubject.next(new Set());
  }

  private sendCloseBeacons(): void {
    const ids = this.getOpenTapIds();
    const apiBase = this.runtimeConfig?.apiBaseUrl ?? '/api/v1';
    const baseUrl = `${apiBase}/dispenser`;
    ids.forEach((id) => {
      const payload = JSON.stringify({
        status: 'close',
        updated_at: new Date().toISOString(),
      });
      navigator.sendBeacon(`${baseUrl}/${id}/status`, payload);
    });
  }
}
