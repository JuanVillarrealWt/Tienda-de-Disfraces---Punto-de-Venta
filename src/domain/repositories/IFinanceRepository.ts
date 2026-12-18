import {
  AuditAction,
  AuditLog,
  CashRegisterClose,
  FinancialMovement,
  MovementType,
  PaymentMethod,
} from '../entities/types';

export interface CreateMovementInput {
  type: MovementType;
  amount: number;
  paymentMethod: PaymentMethod;
  rentalId?: string | null;
  concept: string;
  notes?: string | null;
}

export interface MovementFilters {
  fromDate?: Date;
  toDate?: Date;
  type?: MovementType;
  paymentMethod?: PaymentMethod;
}

export interface CreateCashCloseInput {
  closeDate: Date;
  openingBalance: number;
  cashIncome: number;
  digitalIncome: number;
  cashGuaranteesReceived: number;
  cashGuaranteesReturned: number;
  expenses: number;
  expectedCashBalance: number;
  countedCashBalance: number;
  difference: number;
  notes?: string | null;
}

export interface IFinanceRepository {
  createMovement(input: CreateMovementInput): Promise<FinancialMovement>;
  findMovements(filters?: MovementFilters): Promise<FinancialMovement[]>;
  reverseMovementsByRental(rentalId: string, reason: string): Promise<void>;
  createCashClose(input: CreateCashCloseInput): Promise<CashRegisterClose>;
  findCashCloses(limit?: number): Promise<CashRegisterClose[]>;
}

export interface IAuditLogRepository {
  log(input: {
    entityType: string;
    entityId: string;
    action: AuditAction;
    summary: string;
    details?: string | null;
  }): Promise<AuditLog>;
  findRecent(limit?: number): Promise<AuditLog[]>;
}
