export type CustomerDTO = {
  id: string;
  fullName: string;
  documentId: string | null;
  phone: string;
  secondaryPhone: string | null;
  address: string;
  addressReference: string | null;
  notes: string | null;
  status: 'ACTIVE' | 'WATCHLIST';
  createdAt: string;
};

export type CostumeDTO = {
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
};

export type RentalItemDTO = {
  id: string;
  costumeId: string | null;
  costumeName: string;
  category: string;
  piecesCount: number;
  piecesDetail: string | null;
  unitPrice: number;
  returned: boolean;
  returnedAt: string | null;
};

export type RentalDTO = {
  id: string;
  contractCode: string;
  customerId: string;
  customer?: CustomerDTO;
  costumeId: string | null;
  costumeName: string;
  category: string;
  piecesCount: number;
  piecesDetail: string | null;
  items?: RentalItemDTO[];
  rentalDate: string;
  pickupDate: string | null;
  expectedReturnDate: string;
  actualReturnDate: string | null;
  rentalPrice: number;
  discount: number;
  totalCharged: number;
  paidAmount: number;
  paymentMethod: 'CASH' | 'TRANSFER' | 'CARD' | 'OTHER';
  hasGuarantee: boolean;
  guaranteeType:
    | 'NONE'
    | 'CASH'
    | 'CEDULA'
    | 'PAPELETA'
    | 'PASAPORTE'
    | 'TRANSFER'
    | 'DOCUMENT'
    | 'OBJECT';
  guaranteeAmount: number;
  guaranteeDescription: string | null;
  guaranteeStatus: 'NOT_APPLICABLE' | 'HELD' | 'RETURNED' | 'FORFEITED';
  additionalCharges: number;
  status: 'RESERVED' | 'ACTIVE' | 'OVERDUE' | 'RETURNED' | 'CANCELLED';
  notes: string | null;
};

export type FinancialSummaryDTO = {
  totalRentalIncome: number;
  totalLateAndDamageIncome: number;
  totalForfeitedGuarantees: number;
  totalNetStoreIncome: number;
  totalGuaranteesHeldNow: number;
  totalGuaranteesReturned: number;
  totalExpenses: number;
  cashNetBalance: number;
  digitalNetBalance: number;
};

export type FinancialMovementDTO = {
  id: string;
  type: string;
  amount: number;
  paymentMethod: string;
  rentalId: string | null;
  concept: string;
  notes: string | null;
  isReversed: boolean;
  createdAt: string;
};

export type CashCloseDTO = {
  id: string;
  closeDate: string;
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
};

export type AuditLogDTO = {
  id: string;
  entityType: string;
  action: string;
  summary: string;
  createdAt: string;
};

export function formatMoney(amount: number): string {
  return `$${Number(amount || 0).toFixed(2)}`;
}

export function formatDateShort(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('es-EC', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('es-EC', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const PAYMENT_LABELS: Record<string, string> = {
  CASH: 'Efectivo',
  TRANSFER: 'Transferencia',
  CARD: 'Tarjeta',
  OTHER: 'Otro',
};

export const GUARANTEE_TYPE_LABELS: Record<string, string> = {
  NONE: 'Sin garantía',
  CASH: 'Dinero en efectivo',
  CEDULA: 'Cédula',
  PAPELETA: 'Papeleta de votación',
  PASAPORTE: 'Pasaporte',
  TRANSFER: 'Transferencia',
  DOCUMENT: 'Documento',
  OBJECT: 'Otro (carnet/objeto)',
};

export const MOVEMENT_LABELS: Record<string, string> = {
  RENTAL_INCOME: 'Ingreso por Alquiler',
  LATE_FEE_INCOME: 'Mora por Atraso',
  DAMAGE_INCOME: 'Cobro por Daño',
  GUARANTEE_RECEIVED: 'Garantía Recibida',
  GUARANTEE_RETURNED: 'Garantía Devuelta',
  GUARANTEE_FORFEITED: 'Garantía Retenida',
  EXPENSE: 'Gasto / Salida',
  CASH_ADJUSTMENT: 'Ajuste de Caja',
};
