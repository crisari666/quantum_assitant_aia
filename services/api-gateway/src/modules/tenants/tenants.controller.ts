import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';
import type { JwtPayload } from '../auth/jwt-payload';
import { TenantsService } from './tenants.service';

type Authed = Request & { user: JwtPayload };

@Controller('tenants')
@UseGuards(AuthGuard('jwt'))
export class TenantsController {
  constructor(private readonly tenants: TenantsService) {}

  @Get('me')
  me(@Req() req: Authed) {
    return this.tenants.findByIdForUser(req.user.tenantId, req.user.tenantId);
  }
}
