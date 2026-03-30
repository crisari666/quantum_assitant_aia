import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Lead } from '../../database/entities/lead.entity';
import { Contact } from '../../database/entities/contact.entity';

@Injectable()
export class CrmService {
  constructor(
    @InjectRepository(Lead) private readonly leads: Repository<Lead>,
    @InjectRepository(Contact) private readonly contacts: Repository<Contact>,
  ) {}

  listLeads(tenantId: string) {
    return this.leads.find({ where: { tenantId }, order: { createdAt: 'DESC' } });
  }

  listContacts(tenantId: string) {
    return this.contacts.find({ where: { tenantId }, order: { createdAt: 'DESC' } });
  }

  createLead(
    tenantId: string,
    dto: { displayName: string; email?: string; phone?: string; leadStatus?: string },
  ) {
    const lead = this.leads.create({
      tenantId,
      displayName: dto.displayName,
      email: dto.email ?? null,
      phone: dto.phone ?? null,
      leadStatus: dto.leadStatus ?? 'new',
      attributes: null,
    });
    return this.leads.save(lead);
  }
}
