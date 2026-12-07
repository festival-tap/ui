import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService, Tap, SpendingReport } from '../api.service';
import { OpenTapTrackerService } from './open-tap-tracker.service';

@Injectable({
  providedIn: 'root',
})
export class TrackingApiService {
  constructor(
    private originalApi: ApiService,
    private tracker: OpenTapTrackerService,
  ) {}

  getTaps(): Observable<Tap[]> {
    return this.originalApi.getTaps();
  }

  openTap(tapId: string, timestamp: string): Observable<void> {
    const result = this.originalApi.openTap(tapId, timestamp);
    result.subscribe({
      next: () => this.tracker.addTapId(tapId),
      error: () => {}, // do nothing on error
    });
    return result;
  }

  closeTap(tapId: string, timestamp: string): Observable<void> {
    const result = this.originalApi.closeTap(tapId, timestamp);
    result.subscribe({
      next: () => this.tracker.removeTapId(tapId),
      error: () => {},
    });
    return result;
  }

  createTap(flowVolume: number): Observable<Tap> {
    return this.originalApi.createTap(flowVolume);
  }

  getSpending(tapId: string): Observable<SpendingReport> {
    return this.originalApi.getSpending(tapId);
  }
}
