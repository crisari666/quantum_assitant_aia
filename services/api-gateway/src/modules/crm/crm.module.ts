import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Lead } from '../../database/entities/lead.entity';
import { Contact } from '../../database/entities/contact.entity';
import { CrmService } from './crm.service';
import { CrmController } from './crm.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Lead, Contact])],
  controllers: [CrmController],
  providers: [CrmService],
})
export class CrmModule {}
