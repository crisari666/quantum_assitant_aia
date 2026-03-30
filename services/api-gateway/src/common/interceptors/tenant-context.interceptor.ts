import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import type { JwtPayload } from '../../modules/auth/jwt-payload';

type Req = { user?: JwtPayload; tenantId?: string };

@Injectable()
export class TenantContextInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest() as Req;
    if (req.user?.tenantId) {
      req.tenantId = req.user.tenantId;
    }
    return next.handle();
  }
}
