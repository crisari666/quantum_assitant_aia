import { Body, Controller, Post, UseGuards, BadRequestException, Headers } from '@nestjs/common';
import { IsString, IsUUID, MinLength } from 'class-validator';
import { InternalAuthGuard } from '../../internal/internal-auth.guard';
import { OutboundService } from './outbound.service';

class TextDispatchDto {
  @IsUUID()
  tenant_id!: string;

  @IsUUID()
  channel_connector_id!: string;

  @IsString()
  @MinLength(1)
  external_thread_id!: string;

  @IsString()
  @MinLength(1)
  text!: string;
}

@Controller('internal/v1/outbound')
@UseGuards(InternalAuthGuard)
export class OutboundInternalController {
  constructor(private readonly outbound: OutboundService) {}

  @Post('text-dispatch')
  dispatch(
    @Headers('x-tenant-id') tenantHeader: string,
    @Body() body: TextDispatchDto,
  ): { queued: boolean } {
    if (!tenantHeader || !/^[0-9a-f-]{36}$/i.test(tenantHeader)) {
      throw new BadRequestException('X-Tenant-Id must be a UUID');
    }
    if (body.tenant_id !== tenantHeader) {
      throw new BadRequestException('body.tenant_id must match X-Tenant-Id');
    }
    return this.outbound.queueTextReply(body);
  }
}
