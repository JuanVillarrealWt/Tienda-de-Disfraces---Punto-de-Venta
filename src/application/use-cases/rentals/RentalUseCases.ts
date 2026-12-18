import {
  calculateNetRentalTotal,
  GuaranteeStatus,
  GuaranteeType,
  isRentalOverdue,
  PaymentMethod,
  Rental,
} from '@/domain/entities/types';
import {
  BusinessRuleError,
  NotFoundError,
  ValidationError,
} from '@/domain/errors/DomainError';
import { ICostumeRepository } from '@/domain/repositories/ICostumeRepository';
import { ICustomerRepository } from '@/domain/repositories/ICustomerRepository';
import {
  IAuditLogRepository,
  IFinanceRepository,
} from '@/domain/repositories/IFinanceRepository';
import {
  IRentalRepository,
  RentalFilters,
} from '@/domain/repositories/IRentalRepository';

export interface CreateRentalRequest {
  customerId?: string;
  quickCustomer?: {
    fullName: string;
    phone: string;
    address: string;
    documentId?: string | null;
    addressReference?: string | null;
  };
  costumeId?: string | null;
  costumeName: string;
  category?: string;
  piecesCount: number;
  piecesDetail?: string | null;
  expectedReturnDate: Date;
  rentalPrice: number;
  discount?: number;
  paymentMethod: PaymentMethod;
  hasGuarantee: boolean;
  guaranteeType?: GuaranteeType;
  guaranteeAmount?: number;
  guaranteeDescription?: string | null;
  notes?: string | null;
}

export interface ReturnRentalRequest {
  rentalId: string;
  lateFee?: number;
  damageFee?: number;
  feePaymentMethod?: PaymentMethod;
  guaranteeResolution: 'RETURNED' | 'FORFEITED' | 'NOT_APPLICABLE';
  notes?: string | null;
}

export class RentalUseCases {
  constructor(
    private readonly rentalRepo: IRentalRepository,
    private readonly customerRepo: ICustomerRepository,
    private readonly costumeRepo: ICostumeRepository,
    private readonly financeRepo: IFinanceRepository,
    private readonly auditRepo: IAuditLogRepository
  ) {}

  async listRentals(filters?: RentalFilters): Promise<Rental[]> {
    const rentals = await this.rentalRepo.findAll(filters);
    const now = new Date();
    return rentals.map((r) => ({
      ...r,
      status: isRentalOverdue(r, now) ? 'OVERDUE' : r.status,
    }));
  }

  async createRental(req: CreateRentalRequest): Promise<Rental> {
    const costumeName = req.costumeName?.trim();
    if (!costumeName) {
      throw new ValidationError('Debes indicar el disfraz que lleva el cliente.');
    }
    if (!req.piecesCount || req.piecesCount < 1) {
      throw new ValidationError('El número de piezas debe ser al menos 1.');
    }
    if (req.rentalPrice < 0) {
      throw new ValidationError('El valor del alquiler no puede ser negativo.');
    }

    let customerId = req.customerId;
    if (!customerId && req.quickCustomer) {
      const qc = req.quickCustomer;
      if (!qc.fullName?.trim() || !qc.phone?.trim() || !qc.address?.trim()) {
        throw new ValidationError(
          'Para registrar un cliente nuevo se requiere nombre, teléfono y dirección.'
        );
      }
      const existing = await this.customerRepo.findByPhoneOrDocument(
        qc.phone.trim(),
        qc.documentId?.trim() || null
      );
      if (existing) {
        customerId = existing.id;
      } else {
        const createdCustomer = await this.customerRepo.create({
          fullName: qc.fullName.trim(),
          phone: qc.phone.trim(),
          address: qc.address.trim(),
          documentId: qc.documentId?.trim() || null,
          addressReference: qc.addressReference?.trim() || null,
        });
        customerId = createdCustomer.id;
      }
    }

    if (!customerId) {
      throw new ValidationError('Debes seleccionar o registrar un cliente.');
    }

    const customer = await this.customerRepo.findById(customerId);
    if (!customer) {
      throw new NotFoundError('El cliente seleccionado no existe.');
    }

    if (req.costumeId) {
      const costume = await this.costumeRepo.findById(req.costumeId);
      if (!costume) throw new NotFoundError('El disfraz seleccionado no existe.');
      if (costume.stockAvailable < 1) {
        throw new BusinessRuleError(`No hay stock disponible de "${costume.name}".`);
      }
    }

    const discount = req.discount ?? 0;
    const totalCharged = calculateNetRentalTotal(req.rentalPrice, discount);

    const hasGuarantee = Boolean(req.hasGuarantee);
    const guaranteeType: GuaranteeType = hasGuarantee
      ? req.guaranteeType && req.guaranteeType !== 'NONE'
        ? req.guaranteeType
        : 'CASH'
      : 'NONE';
    const guaranteeAmount =
      hasGuarantee && (guaranteeType === 'CASH' || guaranteeType === 'TRANSFER')
        ? Math.max(0, req.guaranteeAmount ?? 0)
        : 0;
    const guaranteeStatus: GuaranteeStatus = hasGuarantee ? 'HELD' : 'NOT_APPLICABLE';

    if (
      hasGuarantee &&
      (guaranteeType === 'CASH' || guaranteeType === 'TRANSFER') &&
      guaranteeAmount <= 0
    ) {
      throw new ValidationError('Ingresa el monto de la garantía en dinero.');
    }
    if (
      hasGuarantee &&
      (guaranteeType === 'DOCUMENT' || guaranteeType === 'OBJECT') &&
      !req.guaranteeDescription?.trim()
    ) {
      throw new ValidationError('Describe qué deja de garantía (ej. cédula, licencia, objeto).');
    }

    const count = await this.rentalRepo.countAll();
    const contractCode = `ALQ-${String(count + 1).padStart(4, '0')}`;

    const rental = await this.rentalRepo.create({
      contractCode,
      customerId,
      costumeId: req.costumeId ?? null,
      costumeName,
      category: req.category?.trim() || 'General',
      piecesCount: req.piecesCount,
      piecesDetail: req.piecesDetail?.trim() || null,
      rentalDate: new Date(),
      expectedReturnDate: new Date(req.expectedReturnDate),
      rentalPrice: req.rentalPrice,
      discount,
      totalCharged,
      paymentMethod: req.paymentMethod,
      hasGuarantee,
      guaranteeType,
      guaranteeAmount,
      guaranteeDescription: req.guaranteeDescription?.trim() || null,
      guaranteeStatus,
      notes: req.notes?.trim() || null,
    });

    if (req.costumeId) {
      await this.costumeRepo.adjustAvailableStock(req.costumeId, -1);
    }

    if (totalCharged > 0) {
      await this.financeRepo.createMovement({
        type: 'RENTAL_INCOME',
        amount: totalCharged,
        paymentMethod: req.paymentMethod,
        rentalId: rental.id,
        concept: `Alquiler ${contractCode} - ${costumeName} (${customer.fullName})`,
      });
    }

    if (hasGuarantee && guaranteeAmount > 0) {
      await this.financeRepo.createMovement({
        type: 'GUARANTEE_RECEIVED',
        amount: guaranteeAmount,
        paymentMethod: guaranteeType === 'TRANSFER' ? 'TRANSFER' : 'CASH',
        rentalId: rental.id,
        concept: `Garantía recibida ${contractCode} (${customer.fullName})`,
      });
    }

    await this.auditRepo.log({
      entityType: 'Rental',
      entityId: rental.id,
      action: 'CREATE',
      summary: `Alquiler ${contractCode}: ${costumeName} (${req.piecesCount} piezas) para ${customer.fullName} — $${totalCharged.toFixed(2)}`,
    });

    return rental;
  }

  async returnRental(req: ReturnRentalRequest): Promise<Rental> {
    const rental = await this.rentalRepo.findById(req.rentalId);
    if (!rental) throw new NotFoundError('Alquiler no encontrado.');
    if (rental.status === 'RETURNED') {
      throw new BusinessRuleError('Este alquiler ya fue devuelto.');
    }
    if (rental.status === 'CANCELLED') {
      throw new BusinessRuleError('No se puede devolver un alquiler anulado.');
    }

    const lateFee = Math.max(0, req.lateFee ?? 0);
    const damageFee = Math.max(0, req.damageFee ?? 0);
    const additionalCharges = lateFee + damageFee;
    const feeMethod: PaymentMethod = req.feePaymentMethod ?? 'CASH';

    const guaranteeStatus: GuaranteeStatus = rental.hasGuarantee
      ? req.guaranteeResolution === 'FORFEITED'
        ? 'FORFEITED'
        : 'RETURNED'
      : 'NOT_APPLICABLE';

    const updated = await this.rentalRepo.markReturned(rental.id, {
      actualReturnDate: new Date(),
      additionalCharges,
      guaranteeStatus,
      notes: req.notes?.trim() || rental.notes,
    });

    if (rental.costumeId) {
      await this.costumeRepo.adjustAvailableStock(rental.costumeId, 1);
    }

    if (lateFee > 0) {
      await this.financeRepo.createMovement({
        type: 'LATE_FEE_INCOME',
        amount: lateFee,
        paymentMethod: feeMethod,
        rentalId: rental.id,
        concept: `Mora por atraso ${rental.contractCode}`,
      });
    }

    if (damageFee > 0) {
      await this.financeRepo.createMovement({
        type: 'DAMAGE_INCOME',
        amount: damageFee,
        paymentMethod: feeMethod,
        rentalId: rental.id,
        concept: `Cobro por daño/pieza faltante ${rental.contractCode}`,
      });
    }

    if (rental.hasGuarantee && rental.guaranteeAmount > 0) {
      if (guaranteeStatus === 'RETURNED') {
        await this.financeRepo.createMovement({
          type: 'GUARANTEE_RETURNED',
          amount: rental.guaranteeAmount,
          paymentMethod: rental.guaranteeType === 'TRANSFER' ? 'TRANSFER' : 'CASH',
          rentalId: rental.id,
          concept: `Garantía devuelta ${rental.contractCode}`,
        });
      } else if (guaranteeStatus === 'FORFEITED') {
        await this.financeRepo.createMovement({
          type: 'GUARANTEE_FORFEITED',
          amount: rental.guaranteeAmount,
          paymentMethod: rental.guaranteeType === 'TRANSFER' ? 'TRANSFER' : 'CASH',
          rentalId: rental.id,
          concept: `Garantía retenida por daños/mora ${rental.contractCode}`,
        });
      }
    }

    await this.auditRepo.log({
      entityType: 'Rental',
      entityId: rental.id,
      action: 'RETURN',
      summary: `Devolución ${rental.contractCode} (${rental.costumeName}). Garantía: ${guaranteeStatus}. Cargos extra: $${additionalCharges.toFixed(2)}`,
    });

    return updated;
  }

  async cancelRental(rentalId: string, reason: string): Promise<Rental> {
    const rental = await this.rentalRepo.findById(rentalId);
    if (!rental) throw new NotFoundError('Alquiler no encontrado.');
    if (rental.status === 'CANCELLED') {
      throw new BusinessRuleError('El alquiler ya está anulado.');
    }
    if (rental.status === 'RETURNED') {
      throw new BusinessRuleError('No se puede anular un alquiler ya devuelto.');
    }

    const cleanReason = reason?.trim() || 'Anulación administrativa';
    const updated = await this.rentalRepo.updateStatus(
      rental.id,
      'CANCELLED',
      `[ANULADO: ${cleanReason}] ${rental.notes || ''}`.trim()
    );

    if (rental.costumeId) {
      await this.costumeRepo.adjustAvailableStock(rental.costumeId, 1);
    }

    await this.financeRepo.reverseMovementsByRental(rental.id, cleanReason);

    await this.auditRepo.log({
      entityType: 'Rental',
      entityId: rental.id,
      action: 'CANCEL',
      summary: `Alquiler ${rental.contractCode} anulado. Motivo: ${cleanReason}`,
    });

    return updated;
  }
}
