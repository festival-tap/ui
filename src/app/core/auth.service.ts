import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly ADMIN_USER = 'admin';
  private readonly ADMIN_PASS = 'admax';
  private readonly STORAGE_KEY = 'tap_auth';

  constructor(private http: HttpClient) {}

  login(username: string, password: string): boolean {
    if (username === this.ADMIN_USER && password === this.ADMIN_PASS) {
      const auth = btoa(`${username}:${password}`);
      localStorage.setItem(this.STORAGE_KEY, auth);
      return true;
    }
    return false;
  }

  logout(): void {
    localStorage.removeItem(this.STORAGE_KEY);
  }

  getAuthHeader(): { Authorization: string } | null {
    const auth = localStorage.getItem(this.STORAGE_KEY);
    if (auth) {
      return { Authorization: `Basic ${auth}` };
    }
    return null;
  }

  isLoggedIn(): boolean {
    return !!localStorage.getItem(this.STORAGE_KEY);
  }
}
