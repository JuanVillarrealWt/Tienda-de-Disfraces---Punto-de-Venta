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

export interface CreateRentalItemRequest {
  costumeId?: string | null;
  costumeName: string;
  category?: string;
  piecesCount: number;
  piecesDetail?: string | null;
  unitPrice?: number;
}

export interface CreateRentalRequest {
  customerId?: string;
  quickCustomer?: {
    fullName: string;
    phone: string;
    address: string;
    documentId?: string | null;
    addressReference?: string | null;
  };
  items?: CreateRentalItemRequest[];
  costumeId?: string | null;
  costumeName?: string;
  category?: string;
  piecesCount?: number;
  piecesDetail?: string | null;
  isReservation?: boolean;
  pickupDate?: Date | null;
  expectedReturnDate: Date;
  rentalPrice: number;
  discount?: number;
  paidAmount?: number;
  paymentMethod: PaymentMethod;
  hasGuarantee: boolean;
  guaranteeType?: GuaranteeType;
  guaranteeAmount?: number;
  guaranteeDescription?: string | null;
  notes?: string | null;
}

export interface UpdateRentalRequest {
  customerId?: string;
  items?: CreateRentalItemRequest[];
  costumeId?: string | null;
  costumeName?: string;
  category?: string;
  piecesCount?: number;
  piecesDetail?: string | null;
  isReservation?: boolean;
  pickupDate?: Date | null;
  expectedReturnDate: Date;
  rentalPrice: number;
  discount?: number;
  paidAmount?: number;
  paymentMethod: PaymentMethod;
  hasGuarantee: boolean;
  guaranteeType?: GuaranteeType;
  guaranteeAmount?: number;
  guaranteeDescription?: string | null;
  notes?: string | null;
}

export interface PickupRentalRequest {
  rentalId: string;
  additionalPayment?: number;
  paymentMethod?: PaymentMethod;
  hasGuarantee: boolean;
  guaranteeType?: GuaranteeType;
  guaranteeAmount?: number;
  guaranteeDescription?: string | null;
  notes?: string | null;
}

export interface ReturnRentalRequest {
  rentalId: string;
  returnedItemIds?: string[];
  additionalPayment?: number;
  lateFee?: number;
  damageFee?: number;
  feePaymentMethod?: PaymentMethod;
  guaranteeResolution: 'RETURNED' | 'FORFEITED' | 'NOT_APPLICABLE';
  notes?: string | null;
}

const DOC_GUARANTEE_LABELS: Partial<Record<GuaranteeType, string>> = {
  CEDULA: 'Cédula',
  PAPELETA: 'Papeleta de votación',
  PASAPORTE: 'Pasaporte',
};

function resolveGuaranteeDescription(
  guaranteeType: GuaranteeType,
  rawDescription?: string | null
): string | null {
  const trimmed = rawDescription?.trim();
  if (trimmed) return trimmed;
  return DOC_GUARANTEE_LABELS[guaranteeType] ?? null;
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
    const normalizedItems =
      req.items && req.items.length > 0
        ? req.items
            .map((item) => ({
              costumeId: item.costumeId ?? null,
              costumeName: item.costumeName?.trim() || '',
              category: item.category?.trim() || 'General',
              piecesCount: Math.max(1, Number(item.piecesCount || 1)),
              piecesDetail: item.piecesDetail?.trim() || null,
              unitPrice: Math.max(0, Number(item.unitPrice || 0)),
            }))
        : [
            {
              costumeId: req.costumeId ?? null,
              costumeName: req.costumeName?.trim() || '',
              category: req.category?.trim() || 'General',
              piecesCount: Number(req.piecesCount || 0),
              piecesDetail: req.piecesDetail?.trim() || null,
              unitPrice: Math.max(0, Number(req.rentalPrice || 0)),
            },
          ];

    if (normalizedItems.some((item) => !item.costumeName)) {
      throw new ValidationError('Debes indicar el nombre de cada disfraz que lleva el cliente.');
    }
    if (normalizedItems.some((item) => !item.piecesCount || item.piecesCount < 1)) {
      throw new ValidationError('El número de piezas de cada disfraz debe ser al menos 1.');
    }

    const totalPieces = normalizedItems.reduce((sum, item) => sum + item.piecesCount, 0);
    const itemsSumPrice = normalizedItems.reduce((sum, item) => sum + item.unitPrice, 0);
    const effectiveRentalPrice =
      req.items && req.items.length > 0 && req.rentalPrice <= 0
        ? itemsSumPrice
        : req.rentalPrice;

    if (effectiveRentalPrice < 0) {
      throw new ValidationError('El valor del alquiler no puede ser negativo.');
    }

    const costumeNameSummary =
      normalizedItems.length === 1
        ? normalizedItems[0].costumeName
        : `${normalizedItems.map((i) => i.costumeName).join(' + ')}`;
    const primaryCategory =
      normalizedItems.length === 1
        ? normalizedItems[0].category
        : Array.from(new Set(normalizedItems.map((i) => i.category))).join(', ');
    const combinedPiecesDetail =
      normalizedItems.length === 1
        ? normalizedItems[0].piecesDetail
        : normalizedItems
            .map(
              (i) =>
                `${i.costumeName} (${i.piecesCount} pza${i.piecesCount === 1 ? '' : 's'}${
                  i.piecesDetail ? `: ${i.piecesDetail}` : ''
                })`
            )
            .join(' | ');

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

    // Validar stock de cada disfraz del catálogo (agrupando repetidos)
    const stockNeededByCostume = new Map<string, number>();
    for (const item of normalizedItems) {
      if (item.costumeId) {
        stockNeededByCostume.set(
          item.costumeId,
          (stockNeededByCostume.get(item.costumeId) || 0) + 1
        );
      }
    }
    for (const [cid, qty] of stockNeededByCostume.entries()) {
      const costume = await this.costumeRepo.findById(cid);
      if (!costume) throw new NotFoundError('Uno de los disfraces seleccionados no existe.');
      if (costume.stockAvailable < qty) {
        throw new BusinessRuleError(
          `No hay suficiente stock de "${costume.name}" (disponibles: ${costume.stockAvailable}).`
        );
      }
    }

    const discount = req.discount ?? 0;
    const totalCharged = calculateNetRentalTotal(effectiveRentalPrice, discount);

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
      throw new ValidationError('Describe qué deja de garantía.');
    }

    const guaranteeDescription = hasGuarantee
      ? resolveGuaranteeDescription(guaranteeType, req.guaranteeDescription)
      : null;

    const count = await this.rentalRepo.countAll();
    const contractCode = `ALQ-${String(count + 1).padStart(4, '0')}`;

    const isReservation = Boolean(req.isReservation);
    const rentalStatus = isReservation ? 'RESERVED' : 'ACTIVE';
    const paidAmount =
      req.paidAmount !== undefined
        ? Math.min(totalCharged, Math.max(0, Math.round(req.paidAmount * 100) / 100))
        : totalCharged;

    const rental = await this.rentalRepo.create({
      contractCode,
      customerId,
      costumeId: normalizedItems.length === 1 ? normalizedItems[0].costumeId : null,
      costumeName: costumeNameSummary,
      category: primaryCategory,
      piecesCount: totalPieces,
      piecesDetail: combinedPiecesDetail,
      items: normalizedItems,
      status: rentalStatus,
      rentalDate: new Date(),
      pickupDate: isReservation && req.pickupDate ? new Date(req.pickupDate) : null,
      expectedReturnDate: new Date(req.expectedReturnDate),
      rentalPrice: effectiveRentalPrice,
      discount,
      totalCharged,
      paidAmount,
      paymentMethod: req.paymentMethod,
      hasGuarantee,
      guaranteeType,
      guaranteeAmount,
      guaranteeDescription,
      guaranteeStatus,
      notes: req.notes?.trim() || null,
    });

    for (const [cid, qty] of stockNeededByCostume.entries()) {
      await this.costumeRepo.adjustAvailableStock(cid, -qty);
    }

    if (paidAmount > 0) {
      await this.financeRepo.createMovement({
        type: 'RENTAL_INCOME',
        amount: paidAmount,
        paymentMethod: req.paymentMethod,
        rentalId: rental.id,
        concept: `${isReservation ? 'Reserva' : 'Alquiler'} ${contractCode} - ${costumeNameSummary} (${customer.fullName})${paidAmount < totalCharged ? ' (Abono)' : ''}`,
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
      summary: `${isReservation ? 'Reserva' : 'Alquiler'} ${contractCode}: ${costumeNameSummary} (${totalPieces} piezas) para ${customer.fullName} — Total $${totalCharged.toFixed(2)}, Pagado $${paidAmount.toFixed(2)}`,
    });

    return rental;
  }

  async updateRental(rentalId: string, req: UpdateRentalRequest): Promise<Rental> {
    const existing = await this.rentalRepo.findById(rentalId);
    if (!existing) throw new NotFoundError('Alquiler no encontrado.');
    if (existing.status === 'RETURNED' || existing.status === 'CANCELLED') {
      throw new BusinessRuleError('No se puede editar un alquiler ya devuelto o anulado.');
    }

    const normalizedItems =
      req.items && req.items.length > 0
        ? req.items.map((item) => ({
            costumeId: item.costumeId ?? null,
            costumeName: item.costumeName?.trim() || '',
            category: item.category?.trim() || 'General',
            piecesCount: Math.max(1, Number(item.piecesCount || 1)),
            piecesDetail: item.piecesDetail?.trim() || null,
            unitPrice: Math.max(0, Number(item.unitPrice || 0)),
          }))
        : [
            {
              costumeId: req.costumeId ?? null,
              costumeName: req.costumeName?.trim() || '',
              category: req.category?.trim() || 'General',
              piecesCount: Number(req.piecesCount || 0),
              piecesDetail: req.piecesDetail?.trim() || null,
              unitPrice: Math.max(0, Number(req.rentalPrice || 0)),
            },
          ];

    if (normalizedItems.some((item) => !item.costumeName)) {
      throw new ValidationError('Debes indicar el nombre de cada disfraz.');
    }

    const customerId = req.customerId || existing.customerId;
    const customer = await this.customerRepo.findById(customerId);
    if (!customer) throw new NotFoundError('El cliente seleccionado no existe.');

    const totalPieces = normalizedItems.reduce((sum, item) => sum + item.piecesCount, 0);
    const itemsSumPrice = normalizedItems.reduce((sum, item) => sum + item.unitPrice, 0);
    const effectiveRentalPrice =
      req.items && req.items.length > 0 && req.rentalPrice <= 0
        ? itemsSumPrice
        : req.rentalPrice;

    const discount = req.discount ?? 0;
    const totalCharged = calculateNetRentalTotal(effectiveRentalPrice, discount);
    const paidAmount =
      req.paidAmount !== undefined
        ? Math.min(totalCharged, Math.max(0, Math.round(req.paidAmount * 100) / 100))
        : Math.min(totalCharged, existing.paidAmount);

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
      throw new ValidationError('Describe qué deja de garantía.');
    }

    const guaranteeDescription = hasGuarantee
      ? resolveGuaranteeDescription(guaranteeType, req.guaranteeDescription)
      : null;

    // Restaurar stock previo y validar/descontar nuevo stock
    const oldStock = new Map<string, number>();
    if (existing.items && existing.items.length > 0) {
      for (const it of existing.items) {
        if (it.costumeId) oldStock.set(it.costumeId, (oldStock.get(it.costumeId) || 0) + 1);
      }
    } else if (existing.costumeId) {
      oldStock.set(existing.costumeId, 1);
    }

    const newStock = new Map<string, number>();
    for (const it of normalizedItems) {
      if (it.costumeId) newStock.set(it.costumeId, (newStock.get(it.costumeId) || 0) + 1);
    }

    for (const [cid, qty] of oldStock.entries()) {
      await this.costumeRepo.adjustAvailableStock(cid, qty);
    }
    for (const [cid, qty] of newStock.entries()) {
      const costume = await this.costumeRepo.findById(cid);
      if (!costume || costume.stockAvailable < qty) {
        // Revertir restauración si falla
        for (const [ocid, oqty] of oldStock.entries()) {
          await this.costumeRepo.adjustAvailableStock(ocid, -oqty);
        }
        throw new BusinessRuleError(`No hay suficiente stock de "${costume?.name || cid}".`);
      }
    }
    for (const [cid, qty] of newStock.entries()) {
      await this.costumeRepo.adjustAvailableStock(cid, -qty);
    }

    const costumeNameSummary =
      normalizedItems.length === 1
        ? normalizedItems[0].costumeName
        : normalizedItems.map((i) => i.costumeName).join(' + ');
    const primaryCategory =
      normalizedItems.length === 1
        ? normalizedItems[0].category
        : Array.from(new Set(normalizedItems.map((i) => i.category))).join(', ');
    const combinedPiecesDetail =
      normalizedItems.length === 1
        ? normalizedItems[0].piecesDetail
        : normalizedItems
            .map(
              (i) =>
                `${i.costumeName} (${i.piecesCount} pza${i.piecesCount === 1 ? '' : 's'}${
                  i.piecesDetail ? `: ${i.piecesDetail}` : ''
                })`
            )
            .join(' | ');

    const isReservation = Boolean(req.isReservation);
    const nextStatus = isReservation ? 'RESERVED' : 'ACTIVE';

    const updated = await this.rentalRepo.update(existing.id, {
      customerId,
      costumeId: normalizedItems.length === 1 ? normalizedItems[0].costumeId : null,
      costumeName: costumeNameSummary,
      category: primaryCategory,
      piecesCount: totalPieces,
      piecesDetail: combinedPiecesDetail,
      items: normalizedItems,
      status: nextStatus,
      pickupDate: isReservation && req.pickupDate ? new Date(req.pickupDate) : existing.pickupDate,
      expectedReturnDate: new Date(req.expectedReturnDate),
      rentalPrice: effectiveRentalPrice,
      discount,
      totalCharged,
      paidAmount,
      paymentMethod: req.paymentMethod,
      hasGuarantee,
      guaranteeType,
      guaranteeAmount,
      guaranteeDescription,
      guaranteeStatus,
      notes: req.notes?.trim() || null,
    });

    await this.financeRepo.reverseMovementsByRental(existing.id, 'Edición de alquiler');
    if (paidAmount > 0) {
      await this.financeRepo.createMovement({
        type: 'RENTAL_INCOME',
        amount: paidAmount,
        paymentMethod: req.paymentMethod,
        rentalId: updated.id,
        concept: `${isReservation ? 'Reserva' : 'Alquiler'} ${updated.contractCode} - ${costumeNameSummary} (${customer.fullName})`,
      });
    }
    if (hasGuarantee && guaranteeAmount > 0) {
      await this.financeRepo.createMovement({
        type: 'GUARANTEE_RECEIVED',
        amount: guaranteeAmount,
        paymentMethod: guaranteeType === 'TRANSFER' ? 'TRANSFER' : 'CASH',
        rentalId: updated.id,
        concept: `Garantía recibida ${updated.contractCode} (${customer.fullName})`,
      });
    }

    await this.auditRepo.log({
      entityType: 'Rental',
      entityId: updated.id,
      action: 'UPDATE',
      summary: `Alquiler ${updated.contractCode} editado: ${costumeNameSummary} (${totalPieces} pzas) — Total $${totalCharged.toFixed(2)}, Pagado $${paidAmount.toFixed(2)}`,
    });

    return updated;
  }

  async pickupRental(req: PickupRentalRequest): Promise<Rental> {
    const rental = await this.rentalRepo.findById(req.rentalId);
    if (!rental) throw new NotFoundError('Alquiler no encontrado.');
    if (rental.status !== 'RESERVED') {
      throw new BusinessRuleError('Solo se pueden entregar alquileres en estado Reservado.');
    }

    const additionalPayment = Math.max(0, req.additionalPayment ?? 0);
    const nextPaidAmount = Math.min(
      rental.totalCharged,
      Math.round((rental.paidAmount + additionalPayment) * 100) / 100
    );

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
      throw new ValidationError('Describe qué deja de garantía.');
    }

    const guaranteeDescription = hasGuarantee
      ? resolveGuaranteeDescription(guaranteeType, req.guaranteeDescription)
      : null;

    const updated = await this.rentalRepo.markPickedUp(rental.id, {
      pickupDate: new Date(),
      paidAmount: nextPaidAmount,
      hasGuarantee: hasGuarantee || rental.hasGuarantee,
      guaranteeType: hasGuarantee ? guaranteeType : rental.guaranteeType,
      guaranteeAmount: hasGuarantee ? guaranteeAmount : rental.guaranteeAmount,
      guaranteeDescription: hasGuarantee
        ? guaranteeDescription
        : rental.guaranteeDescription,
      guaranteeStatus: hasGuarantee ? guaranteeStatus : rental.guaranteeStatus,
      notes: req.notes?.trim() || rental.notes,
    });

    if (additionalPayment > 0) {
      await this.financeRepo.createMovement({
        type: 'RENTAL_INCOME',
        amount: additionalPayment,
        paymentMethod: req.paymentMethod || rental.paymentMethod,
        rentalId: rental.id,
        concept: `Saldo pagado al retirar ${rental.contractCode}`,
      });
    }

    if (hasGuarantee && guaranteeAmount > 0) {
      await this.financeRepo.createMovement({
        type: 'GUARANTEE_RECEIVED',
        amount: guaranteeAmount,
        paymentMethod: guaranteeType === 'TRANSFER' ? 'TRANSFER' : 'CASH',
        rentalId: rental.id,
        concept: `Garantía recibida al retirar ${rental.contractCode}`,
      });
    }

    await this.auditRepo.log({
      entityType: 'Rental',
      entityId: rental.id,
      action: 'UPDATE',
      summary: `Entrega de reserva ${rental.contractCode} (${rental.costumeName}). Abono: $${additionalPayment.toFixed(2)}. Garantía: ${hasGuarantee ? guaranteeType : 'Sin garantía nueva'}`,
    });

    return updated;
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

    const additionalPayment = Math.max(0, req.additionalPayment ?? 0);
    const nextPaidAmount = Math.min(
      rental.totalCharged,
      Math.round((rental.paidAmount + additionalPayment) * 100) / 100
    );
    const lateFee = Math.max(0, req.lateFee ?? 0);
    const damageFee = Math.max(0, req.damageFee ?? 0);
    const additionalCharges = (rental.additionalCharges || 0) + lateFee + damageFee;
    const feeMethod: PaymentMethod = req.feePaymentMethod ?? 'CASH';

    const items = rental.items ?? [];
    const pendingItems = items.filter((it) => !it.returned);

    let returnedItemIds: string[] = [];
    let markAllReturned = true;

    if (items.length > 0) {
      if (req.returnedItemIds && req.returnedItemIds.length > 0) {
        const requestedSet = new Set(req.returnedItemIds);
        const newlyReturned = pendingItems.filter((it) => requestedSet.has(it.id));
        if (newlyReturned.length === 0) {
          throw new ValidationError('Selecciona al menos un disfraz para devolver.');
        }
        returnedItemIds = newlyReturned.map((it) => it.id);
        markAllReturned = newlyReturned.length >= pendingItems.length;
      } else {
        // Sin lista explícita: devolver todos los pendientes
        returnedItemIds = pendingItems.map((it) => it.id);
        markAllReturned = true;
      }
    }

    const guaranteeStatus: GuaranteeStatus = !markAllReturned
      ? rental.guaranteeStatus
      : rental.hasGuarantee
        ? req.guaranteeResolution === 'FORFEITED'
          ? 'FORFEITED'
          : 'RETURNED'
        : 'NOT_APPLICABLE';

    const updated = await this.rentalRepo.markReturned(rental.id, {
      actualReturnDate: new Date(),
      returnedItemIds,
      markAllReturned,
      paidAmount: nextPaidAmount,
      additionalCharges,
      guaranteeStatus,
      notes: req.notes?.trim() || rental.notes,
    });

    if (additionalPayment > 0) {
      await this.financeRepo.createMovement({
        type: 'RENTAL_INCOME',
        amount: additionalPayment,
        paymentMethod: feeMethod,
        rentalId: rental.id,
        concept: `Saldo pendiente pagado al devolver ${rental.contractCode}`,
      });
    }

    const stockToRestore = new Map<string, number>();
    if (items.length > 0) {
      const returnedSet = new Set(returnedItemIds);
      for (const item of items) {
        if (returnedSet.has(item.id) && item.costumeId) {
          stockToRestore.set(item.costumeId, (stockToRestore.get(item.costumeId) || 0) + 1);
        }
      }
    } else if (rental.costumeId) {
      stockToRestore.set(rental.costumeId, 1);
    }
    for (const [cid, qty] of stockToRestore.entries()) {
      await this.costumeRepo.adjustAvailableStock(cid, qty);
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

    if (markAllReturned && rental.hasGuarantee && rental.guaranteeAmount > 0) {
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
      summary: `${markAllReturned ? 'Devolución completa' : 'Devolución parcial'} ${rental.contractCode} (${rental.costumeName}). Garantía: ${guaranteeStatus}. Cargos extra: $${(lateFee + damageFee).toFixed(2)}`,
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

    const stockToRestore = new Map<string, number>();
    if (rental.items && rental.items.length > 0) {
      for (const item of rental.items) {
        if (item.costumeId) {
          stockToRestore.set(item.costumeId, (stockToRestore.get(item.costumeId) || 0) + 1);
        }
      }
    } else if (rental.costumeId) {
      stockToRestore.set(rental.costumeId, 1);
    }
    for (const [cid, qty] of stockToRestore.entries()) {
      await this.costumeRepo.adjustAvailableStock(cid, qty);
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
