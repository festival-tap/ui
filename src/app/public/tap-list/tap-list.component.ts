import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService, Tap } from '../../core/api.service';

interface TapWithStatus extends Tap {
  status: 'open' | 'close';
  openedAt?: Date;
  intervalId?: ReturnType<typeof setInterval>;  // FIX: Use correct type for browser setInterval
  currentVolume?: number;
}

@Component({
  selector: 'app-tap-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './tap-list.html',
  styleUrls: ['./tap-list.css']
})
export class TapListComponent implements OnInit, OnDestroy {
  taps: TapWithStatus[] = [];
  loading = true;
  error = '';
  readonly VOLUME_LIMIT = 0.15;

  constructor(private api: ApiService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.loadTaps();
  }

  ngOnDestroy(): void {
    this.taps.forEach(tap => {
      if (tap.intervalId) clearInterval(tap.intervalId);
    });
  }

  loadTaps(): void {
    this.loading = true;
    this.api.getTaps().subscribe({
      next: (data) => {
        console.log('Taps loaded:', data);
        this.taps = data.map(tap => ({ ...tap, status: 'close' }));
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error(err);
        this.error = 'Failed to load taps';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  openTap(id: string): void {
    const tap = this.taps.find(t => t.id === id);
    if (!tap || tap.status === 'open') return;

    const openedAt = new Date();
    tap.status = 'open';
    tap.openedAt = openedAt;
    tap.currentVolume = 0;
    this.cdr.detectChanges();

    const intervalId = setInterval(() => {
      if (tap.status !== 'open') {
        if (tap.intervalId) clearInterval(tap.intervalId);
        return;
      }
      const now = new Date();
      const seconds = (now.getTime() - openedAt.getTime()) / 1000;
      const volume = seconds * tap.flow_volume;
      tap.currentVolume = volume;
      this.cdr.detectChanges();

      if (volume >= this.VOLUME_LIMIT) {
        this.closeTap(id, true);
      }
    }, 100);
    tap.intervalId = intervalId;

    this.api.openTap(id, openedAt.toISOString()).subscribe({
      error: (err) => {
        if (err.status === 409) {
          tap.status = 'open';
        } else {
          console.error('Open failed', err);
          this.closeTapLocally(id);
          alert('Failed to open tap');
        }
        this.cdr.detectChanges();
      }
    });
  }

  closeTap(id: string, auto = false): void {
    const tap = this.taps.find(t => t.id === id);
    if (!tap || tap.status === 'close') return;

    this.closeTapLocally(id);
    this.cdr.detectChanges();

    this.api.closeTap(id, new Date().toISOString()).subscribe({
      error: (err) => {
        if (err.status === 409) {
          // already closed, fine
        } else {
          console.error('Close failed', err);
          if (!auto) alert('Failed to close tap');
        }
      }
    });
  }

  private closeTapLocally(id: string): void {
    const tap = this.taps.find(t => t.id === id);
    if (!tap) return;
    tap.status = 'close';
    if (tap.intervalId) {
      clearInterval(tap.intervalId);
      tap.intervalId = undefined;
    }
    tap.openedAt = undefined;
    tap.currentVolume = undefined;
  }
}
