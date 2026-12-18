import { GuaranteeType, PaymentMethod } from '@/domain/entities/types';

export interface ParsedRentalDraft {
  customerName?: string;
  phone?: string;
  documentId?: string;
  address?: string;
  costumeName?: string;
  category?: string;
  piecesCount?: number;
  piecesDetail?: string;
  rentalPrice?: number;
  paymentMethod?: PaymentMethod;
  hasGuarantee?: boolean;
  guaranteeType?: GuaranteeType;
  guaranteeAmount?: number;
  guaranteeDescription?: string;
  expectedReturnDate?: string;
  notes?: string;
  confidenceNote?: string;
}

export interface IAIRentalParser {
  parseFromInput(input: {
    text?: string;
    imageBase64?: string;
    mimeType?: string;
  }): Promise<ParsedRentalDraft>;
}
