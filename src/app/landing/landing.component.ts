import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="landing">
      <div class="hero">
        <h1>🍻 Beer Tap Dispenser</h1>
        <p>Welcome to the festival self-service bar!</p>
        <p class="tagline">Pour your own beer, track your consumption, and enjoy responsibly.</p>
        <div class="buttons">
          <a routerLink="/public" class="btn btn-primary">🎯 Go to Bar</a>
          <a routerLink="/login" class="btn btn-secondary">🔐 Admin Login</a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .landing {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 60vh;
    }
    .hero {
      text-align: center;
      background: rgba(255, 255, 255, 0.9);
      backdrop-filter: blur(10px);
      padding: 3rem 2rem;
      border-radius: 2rem;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
      max-width: 600px;
      width: 90%;
      border: 1px solid rgba(255, 215, 0, 0.5);
    }
    h1 {
      font-size: 2.5rem;
      margin-bottom: 1rem;
      color: #2c3e2f;
    }
    p {
      font-size: 1.2rem;
      margin-bottom: 1rem;
      color: #333;
    }
    .tagline {
      font-size: 1rem;
      color: #666;
      margin-bottom: 2rem;
    }
    .buttons {
      display: flex;
      gap: 1rem;
      justify-content: center;
      flex-wrap: wrap;
    }
    .btn {
      display: inline-block;
      padding: 0.75rem 1.5rem;
      font-size: 1rem;
      font-weight: bold;
      text-decoration: none;
      border-radius: 2rem;
      transition: transform 0.2s, box-shadow 0.2s;
      cursor: pointer;
    }
    .btn-primary {
      background: linear-gradient(135deg, #f5a623, #e67e22);
      color: white;
      border: none;
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.2);
    }
    .btn-primary:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 15px rgba(0, 0, 0, 0.3);
    }
    .btn-secondary {
      background: linear-gradient(135deg, #2c3e2f, #1e2a1e);
      color: white;
      border: none;
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.2);
    }
    .btn-secondary:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 15px rgba(0, 0, 0, 0.3);
    }
    @media (max-width: 480px) {
      .hero {
        padding: 2rem 1rem;
      }
      h1 {
        font-size: 1.8rem;
      }
      .btn {
        padding: 0.5rem 1rem;
      }
    }
  `]
})
export class LandingComponent {}
