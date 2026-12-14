import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AppRuntimeConfigService } from './app-runtime-config.service';

export interface Tap {
  id: string;
  flow_volume: number;
}

export interface Usage {
  opened_at: string;
  closed_at: string | null;
  flow_volume: number;
  volume_dispensed?: number;
  volumeDispensed?: number;
  total_spent?: number;
  totalSpent?: number;
  beer_price?: number;
  beerPrice?: number;
  total_price?: number;
  totalPrice?: number;
}

export interface SpendingReport {
  amount: number;
  usages: Usage[];
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(
    private http: HttpClient,
    private runtimeConfig: AppRuntimeConfigService,
  ) {}

  private get baseUrl(): string {
    return this.runtimeConfig.apiBaseUrl;
  }

  getTaps(): Observable<Tap[]> {
    return this.http.get<Tap[]>(`${this.baseUrl}/dispenser`);
  }

  openTap(tapId: string, timestamp: string): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/dispenser/${tapId}/status`, {
      status: 'open',
      updated_at: timestamp,
    });
  }

  closeTap(tapId: string, timestamp: string): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/dispenser/${tapId}/status`, {
      status: 'close',
      updated_at: timestamp,
    });
  }

  createTap(flowVolume: number): Observable<Tap> {
    return this.http.post<Tap>(`${this.baseUrl}/dispenser`, { flow_volume: flowVolume });
  }

  getSpending(tapId: string): Observable<SpendingReport> {
    return this.http.get<SpendingReport>(`${this.baseUrl}/dispenser/${tapId}/spending`);
  }
}
