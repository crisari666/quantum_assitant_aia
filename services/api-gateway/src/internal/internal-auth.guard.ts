import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

@Injectable()
export class InternalAuthGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const secret = this.config.get<string>('INTERNAL_API_SECRET', '');
    if (!secret) {
      throw new UnauthorizedException('internal API not configured');
    }
    const req = context.switchToHttp().getRequest<Request>();
    const hdr = req.headers.authorization;
    if (hdr !== `Bearer ${secret}`) {
      throw new UnauthorizedException('invalid internal credentials');
    }
    return true;
  }
}
