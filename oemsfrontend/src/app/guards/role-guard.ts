import {inject} from '@angular/core'
import { CanActivateFn,Router,ActivatedRouteSnapshot} from '@angular/router';

export const roleGuard: CanActivateFn = (route:ActivatedRouteSnapshot) => {

  const router=inject(Router);

  const userRole=localStorage.getItem('user_role');
  const allowedRoles=route.data['roles'] as string[];

  if (!userRole){
    router.navigate(['/']);
    return false;
  }

  if (allowedRoles.includes(userRole)){
    return true;
  }

  router.navigate(['/']);
  return true;
};
