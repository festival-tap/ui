import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="login-container">
      <a routerLink="/" class="back-link">← Back to Home</a>
      <h2>Admin Login</h2>
      <div *ngIf="error" class="error">{{ error }}</div>
      <form (ngSubmit)="login()">
        <div><label>Username:</label><input type="text" [(ngModel)]="username" name="username" required></div>
        <div><label>Password:</label><input type="password" [(ngModel)]="password" name="password" required></div>
        <button type="submit">Login</button>
      </form>
    </div>
  `,
  styles: [`
    .login-container { max-width: 300px; margin: 50px auto; padding: 20px; border: 1px solid #ccc; border-radius: 5px; }
    .back-link { display: block; margin-bottom: 20px; color: #007bff; text-decoration: none; }
    .error { color: red; margin-bottom: 10px; }
    div { margin-bottom: 10px; }
    label { display: inline-block; width: 80px; }
    button { width: 100%; }
  `]
})
export class LoginComponent {
  username = '';
  password = '';
  error = '';
  constructor(private auth: AuthService, private router: Router) {}
  login(): void {
    if (this.auth.login(this.username, this.password)) this.router.navigate(['/admin']);
    else this.error = 'Invalid credentials';
  }
}
