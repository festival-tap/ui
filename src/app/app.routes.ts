import { Routes } from '@angular/router';
import { authGuard } from './core/auth-guard';
import { canDeactivateBar } from './guards/can-deactivate-bar.guard';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./landing/landing.component').then(m => m.LandingComponent) },
  { path: 'public', loadComponent: () => import('./public/tap-list/tap-list.component').then(m => m.TapListComponent), canDeactivate: [canDeactivateBar] },
  { path: 'login', loadComponent: () => import('./admin/login/login.component').then(m => m.LoginComponent) },
  { path: 'admin', loadComponent: () => import('./admin/admin-dashboard/admin-dashboard.component').then(m => m.AdminDashboardComponent), canActivate: [authGuard] },
  { path: '**', redirectTo: '' }
];
