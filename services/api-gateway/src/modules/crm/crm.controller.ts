import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';
import type { Request } from 'express';
import type { JwtPayload } from '../auth/jwt-payload';
import { CrmService } from './crm.service';

type Authed = Request & { user: JwtPayload };

class CreateLeadDto {
  @IsString()
  @MinLength(1)
  displayName!: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  leadStatus?: string;
}

@Controller('crm')
@UseGuards(AuthGuard('jwt'))
export class CrmController {
  constructor(private readonly crm: CrmService) {}

  @Get('leads')
  leads(@Req() req: Authed) {
    return this.crm.listLeads(req.user.tenantId);
  }

  @Get('contacts')
  contacts(@Req() req: Authed) {
    return this.crm.listContacts(req.user.tenantId);
  }

  @Post('leads')
  createLead(@Req() req: Authed, @Body() body: CreateLeadDto) {
    return this.crm.createLead(req.user.tenantId, body);
  }
}
