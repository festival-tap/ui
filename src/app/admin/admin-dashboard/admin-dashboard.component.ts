import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, Tap, SpendingReport } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="dashboard">
      <div class="top-bar">
        <a routerLink="/" class="back-link">← Back to Home</a>
        <button (click)="logout()">Logout</button>
      </div>
      <h1>Admin Dashboard</h1>
      <hr />
      <h2>Create New Tap</h2>
      <div>
        <label>Flow volume (L/s):</label>
        <input type="number" step="0.001" [(ngModel)]="newFlowVolume" />
        <button (click)="createTap()">Create</button>
      </div>
      <hr />
      <h2>Existing Taps</h2>
      <div *ngIf="loadingTaps">Loading taps...</div>
      <div *ngFor="let tap of taps" class="tap-item">
        <span>Tap {{ tap.id.substring(0, 8) }}... (flow: {{ tap.flow_volume }} L/s)</span>
        <button (click)="viewSpending(tap.id)">View Spending</button>
      </div>
      <div *ngIf="!loadingTaps && taps.length === 0">No taps found. Create one above.</div>
      <div *ngIf="selectedReport">
        <h3>Spending Report for Tap {{ selectedTapId.substring(0, 8) }}...</h3>
        <p>Total amount: {{ selectedReport.amount | currency: 'EUR' }}</p>
        <table border="1">
          <thead>
            <tr>
              <th>Opened</th>
              <th>Closed</th>
              <th>Volume (L)</th>
              <th>Spent</th>
            </tr>
          </thead>
<tbody>
  <tr *ngFor="let usage of selectedReport.usages">
    <td>{{ usage.opened_at | date: 'short' }}</td>
    <td>{{ usage.closed_at | date: 'short' }}</td>
    <td>{{ (usage.volume_dispensed ?? usage.volumeDispensed ?? 0) | number: '1.3-6' }}</td>
    <td>{{ (usage.beer_price ?? usage.beerPrice ?? 0) | currency: 'EUR' }}/L</td>
    <td>{{ (usage.total_price ?? usage.totalPrice ?? usage.total_spent ?? usage.totalSpent ?? 0) | currency: 'EUR' }}</td>
  </tr>
</tbody>
        </table>
        <button (click)="selectedReport = null">Close</button>
      </div>
    </div>
  `,
  styles: [
    `
      .dashboard {
        padding: 20px;
      }
      .top-bar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 20px;
      }
      .back-link {
        color: #007bff;
        text-decoration: none;
      }
      .tap-item {
        margin: 10px 0;
      }
      button {
        margin-left: 10px;
      }
      table {
        border-collapse: collapse;
        margin-top: 10px;
      }
      th,
      td {
        padding: 5px 10px;
      }
    `,
  ],
})
export class AdminDashboardComponent implements OnInit {
  taps: Tap[] = [];
  newFlowVolume = 0.064;
  loadingTaps = true;
  selectedReport: SpendingReport | null = null;
  selectedTapId = '';

  constructor(
    private api: ApiService,
    private auth: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadTaps();
  }

  loadTaps(): void {
    this.loadingTaps = true;
    this.api.getTaps().subscribe({
      next: (data) => {
        this.taps = data;
        this.loadingTaps = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading taps:', err);
        alert('Failed to load taps');
        this.loadingTaps = false;
        this.cdr.detectChanges();
      },
    });
  }

  createTap(): void {
    if (this.newFlowVolume <= 0) {
      alert('Flow volume must be positive');
      return;
    }
    this.api.createTap(this.newFlowVolume).subscribe({
      next: () => {
        this.loadTaps();
        this.newFlowVolume = 0.064;
      },
      error: (err) => {
        console.error('Create tap error:', err);
        alert('Failed to create tap');
      },
    });
  }

  viewSpending(tapId: string): void {
    this.selectedTapId = tapId;
    this.api.getSpending(tapId).subscribe({
      next: (report) => {
        this.selectedReport = report;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Spending error:', err);
        alert('Failed to load spending report');
      },
    });
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
