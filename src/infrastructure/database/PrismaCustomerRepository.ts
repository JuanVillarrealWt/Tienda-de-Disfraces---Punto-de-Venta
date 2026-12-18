import { Customer, CustomerStatus } from '@/domain/entities/types';
import {
  CreateCustomerInput,
  ICustomerRepository,
  UpdateCustomerInput,
} from '@/domain/repositories/ICustomerRepository';
import { prisma } from './prismaClient';

function mapCustomer(row: {
  id: string;
  fullName: string;
  documentId: string | null;
  phone: string;
  secondaryPhone: string | null;
  address: string;
  addressReference: string | null;
  notes: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}): Customer {
  return {
    ...row,
    status: (row.status as CustomerStatus) || 'ACTIVE',
  };
}

export class PrismaCustomerRepository implements ICustomerRepository {
  async findAll(search?: string): Promise<Customer[]> {
    const rows = await prisma.customer.findMany({
      where: search
        ? {
            OR: [
              { fullName: { contains: search, mode: 'insensitive' } },
              { phone: { contains: search, mode: 'insensitive' } },
              { documentId: { contains: search, mode: 'insensitive' } },
              { address: { contains: search, mode: 'insensitive' } },
            ],
          }
        : undefined,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(mapCustomer);
  }

  async findById(id: string): Promise<Customer | null> {
    const row = await prisma.customer.findUnique({ where: { id } });
    return row ? mapCustomer(row) : null;
  }

  async findByPhoneOrDocument(phone: string, documentId?: string | null): Promise<Customer | null> {
    const orConditions: Array<{ phone?: string; documentId?: string }> = [{ phone }];
    if (documentId) {
      orConditions.push({ documentId });
    }
    const row = await prisma.customer.findFirst({
      where: { OR: orConditions },
    });
    return row ? mapCustomer(row) : null;
  }

  async create(input: CreateCustomerInput): Promise<Customer> {
    const row = await prisma.customer.create({
      data: {
        fullName: input.fullName,
        documentId: input.documentId ?? null,
        phone: input.phone,
        secondaryPhone: input.secondaryPhone ?? null,
        address: input.address,
        addressReference: input.addressReference ?? null,
        notes: input.notes ?? null,
      },
    });
    return mapCustomer(row);
  }

  async update(id: string, input: UpdateCustomerInput): Promise<Customer> {
    const row = await prisma.customer.update({
      where: { id },
      data: {
        fullName: input.fullName,
        documentId: input.documentId,
        phone: input.phone,
        secondaryPhone: input.secondaryPhone,
        address: input.address,
        addressReference: input.addressReference,
        notes: input.notes,
        status: input.status,
      },
    });
    return mapCustomer(row);
  }
}
