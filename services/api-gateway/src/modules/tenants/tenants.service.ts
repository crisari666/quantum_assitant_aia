import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tenant } from '../../database/entities/tenant.entity';

@Injectable()
export class TenantsService {
  constructor(@InjectRepository(Tenant) private readonly tenants: Repository<Tenant>) {}

  async findByIdForUser(tenantId: string, requestTenantId: string) {
    if (tenantId !== requestTenantId) {
      throw new NotFoundException();
    }
    const t = await this.tenants.findOne({ where: { id: tenantId } });
    if (!t) throw new NotFoundException();
    return t;
  }
}
