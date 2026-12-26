import {
  GuaranteeStatus,
  GuaranteeType,
  PaymentMethod,
  Rental,
  RentalStatus,
} from '../entities/types';

export interface RentalFilters {
  status?: 'ALL' | 'NOT_RETURNED' | 'RESERVED' | 'ACTIVE' | 'OVERDUE' | 'RETURNED' | 'CANCELLED' | 'GUARANTEE_HELD';
  search?: string;
  category?: string;
  customerId?: string;
  fromDate?: Date;
  toDate?: Date;
}

export interface CreateRentalItemRecordInput {
  costumeId?: string | null;
  costumeName: string;
  category: string;
  piecesCount: number;
  piecesDetail?: string | null;
  unitPrice: number;
}

export interface CreateRentalRecordInput {
  contractCode: string;
  customerId: string;
  costumeId?: string | null;
  costumeName: string;
  category: string;
  piecesCount: number;
  piecesDetail?: string | null;
  items?: CreateRentalItemRecordInput[];
  status?: RentalStatus;
  rentalDate: Date;
  pickupDate?: Date | null;
  expectedReturnDate: Date;
  rentalPrice: number;
  discount: number;
  totalCharged: number;
  paidAmount: number;
  paymentMethod: PaymentMethod;
  hasGuarantee: boolean;
  guaranteeType: GuaranteeType;
  guaranteeAmount: number;
  guaranteeDescription?: string | null;
  guaranteeStatus: GuaranteeStatus;
  notes?: string | null;
}

export interface CompleteReturnInput {
  actualReturnDate: Date;
  returnedItemIds?: string[];
  markAllReturned: boolean;
  paidAmount?: number;
  additionalCharges: number;
  guaranteeStatus: GuaranteeStatus;
  notes?: string | null;
}

export interface CompletePickupInput {
  pickupDate: Date;
  paidAmount?: number;
  hasGuarantee: boolean;
  guaranteeType: GuaranteeType;
  guaranteeAmount: number;
  guaranteeDescription?: string | null;
  guaranteeStatus: GuaranteeStatus;
  notes?: string | null;
}

export interface UpdateRentalRecordInput {
  customerId: string;
  costumeId?: string | null;
  costumeName: string;
  category: string;
  piecesCount: number;
  piecesDetail?: string | null;
  items?: CreateRentalItemRecordInput[];
  status: RentalStatus;
  pickupDate?: Date | null;
  expectedReturnDate: Date;
  rentalPrice: number;
  discount: number;
  totalCharged: number;
  paidAmount: number;
  paymentMethod: PaymentMethod;
  hasGuarantee: boolean;
  guaranteeType: GuaranteeType;
  guaranteeAmount: number;
  guaranteeDescription?: string | null;
  guaranteeStatus: GuaranteeStatus;
  notes?: string | null;
}

export interface IRentalRepository {
  findAll(filters?: RentalFilters): Promise<Rental[]>;
  findById(id: string): Promise<Rental | null>;
  countAll(): Promise<number>;
  create(input: CreateRentalRecordInput): Promise<Rental>;
  update(id: string, input: UpdateRentalRecordInput): Promise<Rental>;
  markPickedUp(id: string, input: CompletePickupInput): Promise<Rental>;
  markReturned(id: string, input: CompleteReturnInput): Promise<Rental>;
  updateStatus(id: string, status: RentalStatus, notes?: string | null): Promise<Rental>;
}
