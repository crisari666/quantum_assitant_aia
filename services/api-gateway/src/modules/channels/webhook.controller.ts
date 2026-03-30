import {
  Controller,
  ForbiddenException,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Body,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { IsIn, IsOptional, IsString, MinLength } from 'class-validator';
import type { Request } from 'express';
import type { JwtPayload } from '../auth/jwt-payload';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ChannelConnector } from '../../database/entities/channel-connector.entity';
import { ChannelEventsPublisher } from './channel-events.publisher';

type Authed = Request & { user: JwtPayload };

class ChannelWebhookBodyDto {
  @IsString()
  @MinLength(1)
  external_thread_id!: string;

  @IsOptional()
  @IsString()
  text?: string;

  @IsOptional()
  @IsIn(['text', 'media', 'voice_transcript', 'system'])
  kind?: 'text' | 'media' | 'voice_transcript' | 'system';
}

@Controller('channels')
@UseGuards(AuthGuard('jwt'))
export class WebhookController {
  constructor(
    @InjectRepository(ChannelConnector)
    private readonly connectors: Repository<ChannelConnector>,
    private readonly publisher: ChannelEventsPublisher,
  ) {}

  @Post('webhooks/:connectorId')
  async ingest(
    @Req() req: Authed,
    @Param('connectorId', ParseUUIDPipe) connectorId: string,
    @Body() body: ChannelWebhookBodyDto,
  ) {
    const connector = await this.connectors.findOne({ where: { id: connectorId } });
    if (!connector) {
      throw new NotFoundException('connector not found');
    }
    if (connector.tenantId !== req.user.tenantId) {
      throw new ForbiddenException('connector not in tenant');
    }
    const event = this.publisher.buildSyntheticEvent({
      tenantId: req.user.tenantId,
      channelConnectorId: connectorId,
      externalThreadId: body.external_thread_id,
      text: body.text,
      kind: body.kind,
    });
    const published = this.publisher.publishIngested(event);
    return { accepted: true, event_id: event.event_id, published };
  }
}
