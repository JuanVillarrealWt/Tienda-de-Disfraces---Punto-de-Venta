import {
  AuditLog,
  CashRegisterClose,
  FinancialMovement,
  PaymentMethod,
} from '@/domain/entities/types';
import { ValidationError } from '@/domain/errors/DomainError';
import {
  IAuditLogRepository,
  IFinanceRepository,
  MovementFilters,
} from '@/domain/repositories/IFinanceRepository';

export interface FinancialSummary {
  totalRentalIncome: number;
  totalLateAndDamageIncome: number;
  totalForfeitedGuarantees: number;
  totalNetStoreIncome: number;
  totalGuaranteesHeldNow: number;
  totalGuaranteesReturned: number;
  totalExpenses: number;
  cashNetBalance: number;
  digitalNetBalance: number;
}

export class FinanceUseCases {
  constructor(
    private readonly financeRepo: IFinanceRepository,
    private readonly auditRepo: IAuditLogRepository
  ) {}

  async listMovements(filters?: MovementFilters): Promise<FinancialMovement[]> {
    return this.financeRepo.findMovements(filters);
  }

  async getSummary(filters?: MovementFilters): Promise<FinancialSummary> {
    const movements = await this.financeRepo.findMovements(filters);
    const active = movements.filter((m) => !m.isReversed);

    let totalRentalIncome = 0;
    let totalLateAndDamageIncome = 0;
    let totalForfeitedGuarantees = 0;
    let guaranteesReceived = 0;
    let totalGuaranteesReturned = 0;
    let totalExpenses = 0;
    let cashNetBalance = 0;
    let digitalNetBalance = 0;

    for (const m of active) {
      const isCash = m.paymentMethod === 'CASH';
      switch (m.type) {
        case 'RENTAL_INCOME':
          totalRentalIncome += m.amount;
          if (isCash) cashNetBalance += m.amount;
          else digitalNetBalance += m.amount;
          break;
        case 'LATE_FEE_INCOME':
        case 'DAMAGE_INCOME':
          totalLateAndDamageIncome += m.amount;
          if (isCash) cashNetBalance += m.amount;
          else digitalNetBalance += m.amount;
          break;
        case 'GUARANTEE_FORFEITED':
          totalForfeitedGuarantees += m.amount;
          break;
        case 'GUARANTEE_RECEIVED':
          guaranteesReceived += m.amount;
          if (isCash) cashNetBalance += m.amount;
          else digitalNetBalance += m.amount;
          break;
        case 'GUARANTEE_RETURNED':
          totalGuaranteesReturned += m.amount;
          if (isCash) cashNetBalance -= m.amount;
          else digitalNetBalance -= m.amount;
          break;
        case 'EXPENSE':
          totalExpenses += m.amount;
          if (isCash) cashNetBalance -= m.amount;
          else digitalNetBalance -= m.amount;
          break;
        case 'CASH_ADJUSTMENT':
          if (isCash) cashNetBalance += m.amount;
          else digitalNetBalance += m.amount;
          break;
      }
    }

    const totalNetStoreIncome =
      totalRentalIncome + totalLateAndDamageIncome + totalForfeitedGuarantees - totalExpenses;
    const totalGuaranteesHeldNow = Math.max(
      0,
      guaranteesReceived - totalGuaranteesReturned - totalForfeitedGuarantees
    );

    return {
      totalRentalIncome,
      totalLateAndDamageIncome,
      totalForfeitedGuarantees,
      totalNetStoreIncome,
      totalGuaranteesHeldNow,
      totalGuaranteesReturned,
      totalExpenses,
      cashNetBalance,
      digitalNetBalance,
    };
  }

  async recordExpense(input: {
    amount: number;
    concept: string;
    paymentMethod: PaymentMethod;
    notes?: string | null;
  }): Promise<FinancialMovement> {
    if (!input.concept?.trim()) {
      throw new ValidationError('Describe el motivo del gasto.');
    }
    if (!input.amount || input.amount <= 0) {
      throw new ValidationError('El monto del gasto debe ser mayor a 0.');
    }

    const movement = await this.financeRepo.createMovement({
      type: 'EXPENSE',
      amount: input.amount,
      paymentMethod: input.paymentMethod,
      concept: input.concept.trim(),
      notes: input.notes?.trim() || null,
    });

    await this.auditRepo.log({
      entityType: 'FinancialMovement',
      entityId: movement.id,
      action: 'EXPENSE',
      summary: `Gasto registrado: ${movement.concept} — $${movement.amount.toFixed(2)}`,
    });

    return movement;
  }

  async closeCashRegister(input: {
    openingBalance: number;
    countedCashBalance: number;
    notes?: string | null;
  }): Promise<CashRegisterClose> {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const todayMovements = await this.financeRepo.findMovements({
      fromDate: startOfDay,
      toDate: endOfDay,
    });

    let cashIncome = 0;
    let digitalIncome = 0;
    let cashGuaranteesReceived = 0;
    let cashGuaranteesReturned = 0;
    let expenses = 0;

    for (const m of todayMovements) {
      if (m.isReversed) continue;
      if (m.type === 'RENTAL_INCOME' || m.type === 'LATE_FEE_INCOME' || m.type === 'DAMAGE_INCOME') {
        if (m.paymentMethod === 'CASH') cashIncome += m.amount;
        else digitalIncome += m.amount;
      } else if (m.type === 'GUARANTEE_RECEIVED' && m.paymentMethod === 'CASH') {
        cashGuaranteesReceived += m.amount;
      } else if (m.type === 'GUARANTEE_RETURNED' && m.paymentMethod === 'CASH') {
        cashGuaranteesReturned += m.amount;
      } else if (m.type === 'EXPENSE' && m.paymentMethod === 'CASH') {
        expenses += m.amount;
      }
    }

    const expectedCashBalance =
      input.openingBalance +
      cashIncome +
      cashGuaranteesReceived -
      cashGuaranteesReturned -
      expenses;

    const difference = Math.round((input.countedCashBalance - expectedCashBalance) * 100) / 100;

    const close = await this.financeRepo.createCashClose({
      closeDate: new Date(),
      openingBalance: input.openingBalance,
      cashIncome,
      digitalIncome,
      cashGuaranteesReceived,
      cashGuaranteesReturned,
      expenses,
      expectedCashBalance,
      countedCashBalance: input.countedCashBalance,
      difference,
      notes: input.notes?.trim() || null,
    });

    await this.auditRepo.log({
      entityType: 'CashRegisterClose',
      entityId: close.id,
      action: 'CASH_CLOSE',
      summary: `Cierre de caja: Esperado $${expectedCashBalance.toFixed(2)}, Contado $${input.countedCashBalance.toFixed(2)}, Dif $${difference.toFixed(2)}`,
    });

    return close;
  }

  async listCashCloses(limit = 20): Promise<CashRegisterClose[]> {
    return this.financeRepo.findCashCloses(limit);
  }

  async listAuditLogs(limit = 50): Promise<AuditLog[]> {
    return this.auditRepo.findRecent(limit);
  }
}
