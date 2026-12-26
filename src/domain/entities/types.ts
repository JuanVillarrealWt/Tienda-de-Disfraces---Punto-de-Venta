export type CustomerStatus = 'ACTIVE' | 'WATCHLIST';

export interface Customer {
  id: string;
  fullName: string;
  documentId: string | null;
  phone: string;
  secondaryPhone: string | null;
  address: string;
  addressReference: string | null;
  notes: string | null;
  status: CustomerStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface Costume {
  id: string;
  code: string;
  name: string;
  category: string;
  size: string;
  standardPieces: number;
  piecesDescription: string | null;
  suggestedPrice: number;
  stockTotal: number;
  stockAvailable: number;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type RentalStatus = 'RESERVED' | 'ACTIVE' | 'OVERDUE' | 'RETURNED' | 'CANCELLED';
export type PaymentMethod = 'CASH' | 'TRANSFER' | 'CARD' | 'OTHER';
export type GuaranteeType =
  | 'NONE'
  | 'CASH'
  | 'CEDULA'
  | 'PAPELETA'
  | 'PASAPORTE'
  | 'TRANSFER'
  | 'DOCUMENT'
  | 'OBJECT';
export type GuaranteeStatus = 'NOT_APPLICABLE' | 'HELD' | 'RETURNED' | 'FORFEITED';

export interface RentalItem {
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
}

export interface Rental {
  id: string;
  contractCode: string;
  customerId: string;
  customer?: Customer;
  costumeId: string | null;
  costumeName: string;
  category: string;
  piecesCount: number;
  piecesDetail: string | null;
  items?: RentalItem[];
  rentalDate: Date;
  pickupDate: Date | null;
  expectedReturnDate: Date;
  actualReturnDate: Date | null;
  rentalPrice: number;
  discount: number;
  totalCharged: number;
  paidAmount: number;
  paymentMethod: PaymentMethod;
  hasGuarantee: boolean;
  guaranteeType: GuaranteeType;
  guaranteeAmount: number;
  guaranteeDescription: string | null;
  guaranteeStatus: GuaranteeStatus;
  additionalCharges: number;
  status: RentalStatus;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type MovementType =
  | 'RENTAL_INCOME'
  | 'LATE_FEE_INCOME'
  | 'DAMAGE_INCOME'
  | 'GUARANTEE_RECEIVED'
  | 'GUARANTEE_RETURNED'
  | 'GUARANTEE_FORFEITED'
  | 'EXPENSE'
  | 'CASH_ADJUSTMENT';

export interface FinancialMovement {
  id: string;
  type: MovementType;
  amount: number;
  paymentMethod: PaymentMethod;
  rentalId: string | null;
  concept: string;
  notes: string | null;
  isReversed: boolean;
  reversedAt: Date | null;
  createdAt: Date;
}

export interface CashRegisterClose {
  id: string;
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
  notes: string | null;
  createdAt: Date;
}

export type AuditAction = 'CREATE' | 'UPDATE' | 'RETURN' | 'CANCEL' | 'CASH_CLOSE' | 'EXPENSE';

export interface AuditLog {
  id: string;
  entityType: string;
  entityId: string;
  action: AuditAction;
  summary: string;
  details: string | null;
  createdAt: Date;
}

/**
 * Pure domain calculation: determines if a rental is overdue relative to referenceDate.
 */
export function isRentalOverdue(rental: Pick<Rental, 'status' | 'expectedReturnDate'>, referenceDate = new Date()): boolean {
  if (rental.status === 'RETURNED' || rental.status === 'CANCELLED' || rental.status === 'RESERVED') {
    return false;
  }
  const endOfExpectedDay = new Date(rental.expectedReturnDate);
  endOfExpectedDay.setHours(23, 59, 59, 999);
  return referenceDate.getTime() > endOfExpectedDay.getTime();
}

/**
 * Pure domain calculation: computes net charged amount with non-negative guarantee.
 */
export function calculateNetRentalTotal(rentalPrice: number, discount: number): number {
  const net = rentalPrice - discount;
  return net < 0 ? 0 : Math.round(net * 100) / 100;
}
