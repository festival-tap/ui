import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../api.service';

@Injectable({
  providedIn: 'root'
})
export class CloseAllTapsService {
  constructor(private api: ApiService) {}

  async closeAllTaps(tapIds: string[]): Promise<void> {
    if (!tapIds.length) {
      return;
    }

    const timestamp = new Date().toISOString();
    const closePromises = tapIds.map(tapId =>
      firstValueFrom(this.api.closeTap(tapId, timestamp)).catch(error => {
        console.warn(`Failed to close tap ${tapId}:`, error);
        return null;
      })
    );

    await Promise.allSettled(closePromises);
  }
}
