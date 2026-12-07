import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-confirm-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="modal-overlay" *ngIf="isVisible" (click)="onOverlayClick($event)">
      <div class="modal-container">
        <div class="modal-header">
          <h3>{{ title }}</h3>
        </div>
        <div class="modal-body">
          <p>{{ message }}</p>
        </div>
        <div class="modal-footer">
          <button class="btn-cancel" (click)="cancel()">{{ cancelButtonText }}</button>
          <button class="btn-confirm" (click)="confirm()">{{ confirmButtonText }}</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.6);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 2000;
      animation: fadeIn 0.2s ease-out;
    }
    .modal-container {
      background: rgba(30, 30, 40, 0.95);
      border-radius: 1rem;
      padding: 1.5rem;
      max-width: 400px;
      width: 90%;
      box-shadow: 0 20px 35px rgba(0, 0, 0, 0.3);
      border: 1px solid rgba(255, 215, 0, 0.4);
      animation: slideUp 0.2s ease-out;
    }
    .modal-header h3 {
      margin: 0 0 0.5rem 0;
      color: #ffd700;
      font-size: 1.4rem;
    }
    .modal-body p {
      margin: 0 0 1.5rem 0;
      color: #eee;
      font-size: 1rem;
      line-height: 1.4;
    }
    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 1rem;
    }
    .btn-cancel, .btn-confirm {
      padding: 0.6rem 1.2rem;
      border: none;
      border-radius: 2rem;
      font-weight: bold;
      cursor: pointer;
      transition: transform 0.1s, background 0.2s;
    }
    .btn-cancel {
      background: #555;
      color: white;
    }
    .btn-cancel:hover {
      background: #666;
      transform: scale(1.02);
    }
    .btn-confirm {
      background: linear-gradient(135deg, #f5a623, #e67e22);
      color: white;
    }
    .btn-confirm:hover {
      background: linear-gradient(135deg, #e67e22, #d35400);
      transform: scale(1.02);
    }
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    @keyframes slideUp {
      from { transform: translateY(30px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }
  `]
})
export class ConfirmModalComponent {
  @Input() title = 'Confirm';
  @Input() message = 'Are you sure?';
  @Input() confirmButtonText = 'Yes';
  @Input() cancelButtonText = 'No';

  @Output() confirmEvent = new EventEmitter<void>();
  @Output() cancelEvent = new EventEmitter<void>();

  isVisible = false;

  private resolvePromise: ((value: boolean) => void) | null = null;

  show(): Promise<boolean> {
    this.isVisible = true;
    return new Promise((resolve) => {
      this.resolvePromise = resolve;
    });
  }

  confirm() {
    this.isVisible = false;
    if (this.resolvePromise) this.resolvePromise(true);
    this.confirmEvent.emit();
  }

  cancel() {
    this.isVisible = false;
    if (this.resolvePromise) this.resolvePromise(false);
    this.cancelEvent.emit();
  }

  onOverlayClick(event: MouseEvent) {
    // Close only if clicking exactly on the overlay (not modal container)
    if (event.target === event.currentTarget) {
      this.cancel();
    }
  }
}
