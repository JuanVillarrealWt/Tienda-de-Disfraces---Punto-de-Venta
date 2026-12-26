import {
  CustomerStatus,
  GuaranteeStatus,
  GuaranteeType,
  isRentalOverdue,
  PaymentMethod,
  Rental,
  RentalStatus,
} from '@/domain/entities/types';
import {
  CompletePickupInput,
  CompleteReturnInput,
  CreateRentalRecordInput,
  IRentalRepository,
  RentalFilters,
  UpdateRentalRecordInput,
} from '@/domain/repositories/IRentalRepository';
import { prisma } from './prismaClient';

function mapRental(row: {
  id: string;
  contractCode: string;
  customerId: string;
  costumeId: string | null;
  costumeName: string;
  category: string;
  piecesCount: number;
  piecesDetail: string | null;
  rentalDate: Date;
  pickupDate: Date | null;
  expectedReturnDate: Date;
  actualReturnDate: Date | null;
  rentalPrice: number;
  discount: number;
  totalCharged: number;
  paidAmount: number;
  paymentMethod: string;
  hasGuarantee: boolean;
  guaranteeType: string;
  guaranteeAmount: number;
  guaranteeDescription: string | null;
  guaranteeStatus: string;
  additionalCharges: number;
  status: string;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  items?: Array<{
    id: string;
    rentalId: string;
    costumeId: string | null;
    costumeName: string;
    category: string;
    piecesCount: number;
    piecesDetail: string | null;
    unitPrice: number;
    returned: boolean;
    returnedAt: Date | null;
    createdAt: Date;
  }>;
  customer?: {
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
  };
}): Rental {
  return {
    ...row,
    paymentMethod: row.paymentMethod as PaymentMethod,
    guaranteeType: row.guaranteeType as GuaranteeType,
    guaranteeStatus: row.guaranteeStatus as GuaranteeStatus,
    status: row.status as RentalStatus,
    items: row.items,
    customer: row.customer
      ? {
          ...row.customer,
          status: row.customer.status as CustomerStatus,
        }
      : undefined,
  };
}

export class PrismaRentalRepository implements IRentalRepository {
  async findAll(filters?: RentalFilters): Promise<Rental[]> {
    const where: Record<string, unknown> = {};

    if (filters?.customerId) {
      where.customerId = filters.customerId;
    }
    if (filters?.category && filters.category !== 'ALL') {
      where.AND = [
        {
          OR: [
            { category: { contains: filters.category, mode: 'insensitive' } },
            { items: { some: { category: { equals: filters.category, mode: 'insensitive' } } } },
          ],
        },
      ];
    }
    if (filters?.fromDate || filters?.toDate) {
      where.rentalDate = {
        ...(filters.fromDate ? { gte: filters.fromDate } : {}),
        ...(filters.toDate ? { lte: filters.toDate } : {}),
      };
    }
    if (filters?.search) {
      const q = filters.search.trim();
      where.OR = [
        { contractCode: { contains: q, mode: 'insensitive' } },
        { costumeName: { contains: q, mode: 'insensitive' } },
        { category: { contains: q, mode: 'insensitive' } },
        { items: { some: { costumeName: { contains: q, mode: 'insensitive' } } } },
        { customer: { fullName: { contains: q, mode: 'insensitive' } } },
        { customer: { phone: { contains: q, mode: 'insensitive' } } },
        { customer: { documentId: { contains: q, mode: 'insensitive' } } },
      ];
    }

    if (filters?.status === 'RETURNED') {
      where.status = 'RETURNED';
    } else if (filters?.status === 'RESERVED') {
      where.status = 'RESERVED';
    } else if (filters?.status === 'CANCELLED') {
      where.status = 'CANCELLED';
    } else if (filters?.status === 'NOT_RETURNED' || filters?.status === 'ACTIVE' || filters?.status === 'OVERDUE') {
      where.status = 'ACTIVE';
    } else if (filters?.status === 'GUARANTEE_HELD') {
      where.guaranteeStatus = 'HELD';
    }

    const rows = await prisma.rental.findMany({
      where,
      include: { customer: true, items: true },
      orderBy: { createdAt: 'desc' },
    });

    const mapped = rows.map(mapRental);
    const now = new Date();

    if (filters?.status === 'OVERDUE') {
      return mapped.filter((r) => isRentalOverdue(r, now));
    }
    if (filters?.status === 'ACTIVE') {
      return mapped.filter((r) => !isRentalOverdue(r, now));
    }

    return mapped;
  }

  async findById(id: string): Promise<Rental | null> {
    const row = await prisma.rental.findUnique({
      where: { id },
      include: { customer: true, items: true },
    });
    return row ? mapRental(row) : null;
  }

  async countAll(): Promise<number> {
    return prisma.rental.count();
  }

  async create(input: CreateRentalRecordInput): Promise<Rental> {
    const row = await prisma.rental.create({
      data: {
        contractCode: input.contractCode,
        customerId: input.customerId,
        costumeId: input.costumeId ?? null,
        costumeName: input.costumeName,
        category: input.category,
        piecesCount: input.piecesCount,
        piecesDetail: input.piecesDetail ?? null,
        rentalDate: input.rentalDate,
        pickupDate: input.pickupDate ?? null,
        expectedReturnDate: input.expectedReturnDate,
        rentalPrice: input.rentalPrice,
        discount: input.discount,
        totalCharged: input.totalCharged,
        paidAmount: input.paidAmount,
        paymentMethod: input.paymentMethod,
        hasGuarantee: input.hasGuarantee,
        guaranteeType: input.guaranteeType,
        guaranteeAmount: input.guaranteeAmount,
        guaranteeDescription: input.guaranteeDescription ?? null,
        guaranteeStatus: input.guaranteeStatus,
        notes: input.notes ?? null,
        status: input.status ?? 'ACTIVE',
        items:
          input.items && input.items.length > 0
            ? {
                create: input.items.map((item) => ({
                  costumeId: item.costumeId ?? null,
                  costumeName: item.costumeName,
                  category: item.category,
                  piecesCount: item.piecesCount,
                  piecesDetail: item.piecesDetail ?? null,
                  unitPrice: item.unitPrice,
                })),
              }
            : undefined,
      },
      include: { customer: true, items: true },
    });
    return mapRental(row);
  }

  async update(id: string, input: UpdateRentalRecordInput): Promise<Rental> {
    await prisma.rentalItem.deleteMany({ where: { rentalId: id } });
    const row = await prisma.rental.update({
      where: { id },
      data: {
        customerId: input.customerId,
        costumeId: input.costumeId ?? null,
        costumeName: input.costumeName,
        category: input.category,
        piecesCount: input.piecesCount,
        piecesDetail: input.piecesDetail ?? null,
        status: input.status,
        pickupDate: input.pickupDate ?? null,
        expectedReturnDate: input.expectedReturnDate,
        rentalPrice: input.rentalPrice,
        discount: input.discount,
        totalCharged: input.totalCharged,
        paidAmount: input.paidAmount,
        paymentMethod: input.paymentMethod,
        hasGuarantee: input.hasGuarantee,
        guaranteeType: input.guaranteeType,
        guaranteeAmount: input.guaranteeAmount,
        guaranteeDescription: input.guaranteeDescription ?? null,
        guaranteeStatus: input.guaranteeStatus,
        notes: input.notes ?? null,
        items:
          input.items && input.items.length > 0
            ? {
                create: input.items.map((item) => ({
                  costumeId: item.costumeId ?? null,
                  costumeName: item.costumeName,
                  category: item.category,
                  piecesCount: item.piecesCount,
                  piecesDetail: item.piecesDetail ?? null,
                  unitPrice: item.unitPrice,
                })),
              }
            : undefined,
      },
      include: { customer: true, items: true },
    });
    return mapRental(row);
  }

  async markPickedUp(id: string, input: CompletePickupInput): Promise<Rental> {
    const row = await prisma.rental.update({
      where: { id },
      data: {
        status: 'ACTIVE',
        pickupDate: input.pickupDate,
        ...(input.paidAmount !== undefined ? { paidAmount: input.paidAmount } : {}),
        hasGuarantee: input.hasGuarantee,
        guaranteeType: input.guaranteeType,
        guaranteeAmount: input.guaranteeAmount,
        guaranteeDescription: input.guaranteeDescription ?? null,
        guaranteeStatus: input.guaranteeStatus,
        notes: input.notes ?? undefined,
      },
      include: { customer: true, items: true },
    });
    return mapRental(row);
  }

  async markReturned(id: string, input: CompleteReturnInput): Promise<Rental> {
    if (input.returnedItemIds && input.returnedItemIds.length > 0) {
      await prisma.rentalItem.updateMany({
        where: { id: { in: input.returnedItemIds }, rentalId: id },
        data: { returned: true, returnedAt: input.actualReturnDate },
      });
    }

    const row = await prisma.rental.update({
      where: { id },
      data: {
        ...(input.markAllReturned
          ? { status: 'RETURNED', actualReturnDate: input.actualReturnDate }
          : {}),
        ...(input.paidAmount !== undefined ? { paidAmount: input.paidAmount } : {}),
        additionalCharges: input.additionalCharges,
        guaranteeStatus: input.guaranteeStatus,
        notes: input.notes ?? undefined,
      },
      include: { customer: true, items: true },
    });
    return mapRental(row);
  }

  async updateStatus(id: string, status: RentalStatus, notes?: string | null): Promise<Rental> {
    const row = await prisma.rental.update({
      where: { id },
      data: {
        status,
        notes: notes ?? undefined,
      },
      include: { customer: true, items: true },
    });
    return mapRental(row);
  }
}
