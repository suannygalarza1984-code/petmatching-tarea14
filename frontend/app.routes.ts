import { Routes } from '@angular/router';
import { authGuard, noAuthGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  {
    path: 'auth',
    canActivate: [noAuthGuard],
    loadChildren: () => import('./features/auth/auth.routes').then(m => m.authRoutes)
  },
  {
    path: 'home',
    canActivate: [authGuard],
    loadComponent: () => import('./features/home/home.component').then(m => m.HomeComponent)
  },
  {
    path: 'profile/me',
    canActivate: [authGuard],
    loadComponent: () => import('./features/profile/profile.component').then(m => m.ProfileComponent)
  },
  {
    path: 'profile/edit',
    canActivate: [authGuard],
    loadComponent: () => import('./features/edit-profile/edit-profile.component').then(m => m.EditProfileComponent)
  },
  {
    path: 'mascotas/nueva',
    canActivate: [authGuard],
    loadComponent: () => import('./features/agregar-mascota/agregar-mascota.component').then(m => m.AgregarMascotaComponent)
  },
  {
    path: 'publicar',
    canActivate: [authGuard],
    loadComponent: () => import('./features/publicar/publicar.component').then(m => m.PublicarComponent)
  },
  {
    path: 'admin',
    loadChildren: () => import('./features/admin/admin.routes').then(m => m.adminRoutes)
  },
  { path: '**', redirectTo: 'home' }
];
