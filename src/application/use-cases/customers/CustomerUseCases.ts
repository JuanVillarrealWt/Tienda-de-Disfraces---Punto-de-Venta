import { Customer } from '@/domain/entities/types';
import { NotFoundError, ValidationError } from '@/domain/errors/DomainError';
import {
  CreateCustomerInput,
  ICustomerRepository,
  UpdateCustomerInput,
} from '@/domain/repositories/ICustomerRepository';
import { IAuditLogRepository } from '@/domain/repositories/IFinanceRepository';

export class CustomerUseCases {
  constructor(
    private readonly customerRepo: ICustomerRepository,
    private readonly auditRepo: IAuditLogRepository
  ) {}

  async listCustomers(search?: string): Promise<Customer[]> {
    return this.customerRepo.findAll(search?.trim() || undefined);
  }

  async getCustomer(id: string): Promise<Customer> {
    const customer = await this.customerRepo.findById(id);
    if (!customer) {
      throw new NotFoundError('Cliente no encontrado.');
    }
    return customer;
  }

  async createCustomer(input: CreateCustomerInput): Promise<Customer> {
    const fullName = input.fullName?.trim();
    const phone = input.phone?.trim();
    const address = input.address?.trim();

    if (!fullName) throw new ValidationError('El nombre completo del cliente es obligatorio.');
    if (!phone) throw new ValidationError('El número de teléfono es obligatorio.');
    if (!address) throw new ValidationError('La dirección del cliente es obligatoria.');

    const normalizedDoc = input.documentId?.trim() || null;
    const existing = await this.customerRepo.findByPhoneOrDocument(phone, normalizedDoc);
    if (existing) {
      throw new ValidationError(
        `Ya existe un cliente registrado con ese teléfono o cédula (${existing.fullName}).`
      );
    }

    const created = await this.customerRepo.create({
      ...input,
      fullName,
      phone,
      address,
      documentId: normalizedDoc,
      secondaryPhone: input.secondaryPhone?.trim() || null,
      addressReference: input.addressReference?.trim() || null,
      notes: input.notes?.trim() || null,
    });

    await this.auditRepo.log({
      entityType: 'Customer',
      entityId: created.id,
      action: 'CREATE',
      summary: `Cliente registrado: ${created.fullName} (${created.phone})`,
    });

    return created;
  }

  async updateCustomer(id: string, input: UpdateCustomerInput): Promise<Customer> {
    const existing = await this.customerRepo.findById(id);
    if (!existing) {
      throw new NotFoundError('Cliente no encontrado.');
    }

    const updated = await this.customerRepo.update(id, {
      ...input,
      fullName: input.fullName?.trim(),
      phone: input.phone?.trim(),
      address: input.address?.trim(),
    });

    await this.auditRepo.log({
      entityType: 'Customer',
      entityId: updated.id,
      action: 'UPDATE',
      summary: `Cliente actualizado: ${updated.fullName}`,
    });

    return updated;
  }
}
