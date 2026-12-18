import {
  AuditAction,
  AuditLog,
  CashRegisterClose,
  FinancialMovement,
  MovementType,
  PaymentMethod,
} from '@/domain/entities/types';
import {
  CreateCashCloseInput,
  CreateMovementInput,
  IAuditLogRepository,
  IFinanceRepository,
  MovementFilters,
} from '@/domain/repositories/IFinanceRepository';
import { prisma } from './prismaClient';

export class PrismaFinanceRepository implements IFinanceRepository {
  async createMovement(input: CreateMovementInput): Promise<FinancialMovement> {
    const row = await prisma.financialMovement.create({
      data: {
        type: input.type,
        amount: input.amount,
        paymentMethod: input.paymentMethod,
        rentalId: input.rentalId ?? null,
        concept: input.concept,
        notes: input.notes ?? null,
      },
    });
    return {
      ...row,
      type: row.type as MovementType,
      paymentMethod: row.paymentMethod as PaymentMethod,
    };
  }

  async findMovements(filters?: MovementFilters): Promise<FinancialMovement[]> {
    const where: Record<string, unknown> = {};
    if (filters?.type) where.type = filters.type;
    if (filters?.paymentMethod) where.paymentMethod = filters.paymentMethod;
    if (filters?.fromDate || filters?.toDate) {
      where.createdAt = {
        ...(filters.fromDate ? { gte: filters.fromDate } : {}),
        ...(filters.toDate ? { lte: filters.toDate } : {}),
      };
    }

    const rows = await prisma.financialMovement.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((row) => ({
      ...row,
      type: row.type as MovementType,
      paymentMethod: row.paymentMethod as PaymentMethod,
    }));
  }

  async reverseMovementsByRental(rentalId: string, reason: string): Promise<void> {
    await prisma.financialMovement.updateMany({
      where: { rentalId, isReversed: false },
      data: {
        isReversed: true,
        reversedAt: new Date(),
        notes: `ANULADO: ${reason}`,
      },
    });
  }

  async createCashClose(input: CreateCashCloseInput): Promise<CashRegisterClose> {
    return prisma.cashRegisterClose.create({
      data: input,
    });
  }

  async findCashCloses(limit = 20): Promise<CashRegisterClose[]> {
    return prisma.cashRegisterClose.findMany({
      orderBy: { closeDate: 'desc' },
      take: limit,
    });
  }
}

export class PrismaAuditLogRepository implements IAuditLogRepository {
  async log(input: {
    entityType: string;
    entityId: string;
    action: AuditAction;
    summary: string;
    details?: string | null;
  }): Promise<AuditLog> {
    const row = await prisma.auditLog.create({
      data: {
        entityType: input.entityType,
        entityId: input.entityId,
        action: input.action,
        summary: input.summary,
        details: input.details ?? null,
      },
    });
    return {
      ...row,
      action: row.action as AuditAction,
    };
  }

  async findRecent(limit = 50): Promise<AuditLog[]> {
    const rows = await prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.map((row) => ({
      ...row,
      action: row.action as AuditAction,
    }));
  }
}
