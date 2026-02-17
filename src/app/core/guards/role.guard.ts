import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

export const roleGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const requiredRoles: string[] = route.data['roles'] ?? [];
  const user = authService.currentUser();

  if (user && requiredRoles.includes(user.role)) {
    return true;
  }

  return router.createUrlTree(['/']);
};
