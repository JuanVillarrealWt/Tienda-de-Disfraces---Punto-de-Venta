import { describe, expect, it } from 'vitest';
import {
  calculateNetRentalTotal,
  Customer,
  FinancialMovement,
  isRentalOverdue,
  Rental,
} from '@/domain/entities/types';
import { RentalUseCases } from '@/application/use-cases/rentals/RentalUseCases';
import { FinanceUseCases } from '@/application/use-cases/finance/FinanceUseCases';
import { ICustomerRepository } from '@/domain/repositories/ICustomerRepository';
import { ICostumeRepository } from '@/domain/repositories/ICostumeRepository';
import { IRentalRepository } from '@/domain/repositories/IRentalRepository';
import { IAuditLogRepository, IFinanceRepository } from '@/domain/repositories/IFinanceRepository';

function createInMemoryDeps() {
  const customers: Customer[] = [];
  const rentals: Rental[] = [];
  const movements: FinancialMovement[] = [];

  const customerRepo: ICustomerRepository = {
    findAll: async () => customers,
    findById: async (id) => customers.find((c) => c.id === id) || null,
    findByPhoneOrDocument: async (phone) =>
      customers.find((c) => c.phone === phone) || null,
    create: async (input) => {
      const c: Customer = {
        id: `cust-${customers.length + 1}`,
        fullName: input.fullName,
        documentId: input.documentId ?? null,
        phone: input.phone,
        secondaryPhone: null,
        address: input.address,
        addressReference: input.addressReference ?? null,
        notes: null,
        status: 'ACTIVE',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      customers.push(c);
      return c;
    },
    update: async (id) => customers.find((c) => c.id === id)!,
  };

  const costumeRepo: ICostumeRepository = {
    findAll: async () => [],
    findById: async () => null,
    listCategories: async () => ['Superhéroes'],
    create: async () => {
      throw new Error('Not used');
    },
    update: async () => {
      throw new Error('Not used');
    },
    adjustAvailableStock: async () => {},
  };

  const rentalRepo: IRentalRepository = {
    findAll: async () => rentals,
    findById: async (id) => rentals.find((r) => r.id === id) || null,
    countAll: async () => rentals.length,
    create: async (input) => {
      const r: Rental = {
        ...input,
        id: `rent-${rentals.length + 1}`,
        costumeId: input.costumeId ?? null,
        piecesDetail: input.piecesDetail ?? null,
        guaranteeDescription: input.guaranteeDescription ?? null,
        notes: input.notes ?? null,
        actualReturnDate: null,
        additionalCharges: 0,
        status: 'ACTIVE',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      rentals.push(r);
      return r;
    },
    markReturned: async (id, input) => {
      const r = rentals.find((x) => x.id === id)!;
      r.status = 'RETURNED';
      r.actualReturnDate = input.actualReturnDate;
      r.additionalCharges = input.additionalCharges;
      r.guaranteeStatus = input.guaranteeStatus;
      return r;
    },
    updateStatus: async (id, status) => {
      const r = rentals.find((x) => x.id === id)!;
      r.status = status;
      return r;
    },
  };

  const financeRepo: IFinanceRepository = {
    createMovement: async (input) => {
      const m: FinancialMovement = {
        id: `mov-${movements.length + 1}`,
        type: input.type,
        amount: input.amount,
        paymentMethod: input.paymentMethod,
        rentalId: input.rentalId ?? null,
        concept: input.concept,
        notes: input.notes ?? null,
        isReversed: false,
        reversedAt: null,
        createdAt: new Date(),
      };
      movements.push(m);
      return m;
    },
    findMovements: async () => movements,
    reverseMovementsByRental: async (rentalId) => {
      movements
        .filter((m) => m.rentalId === rentalId)
        .forEach((m) => {
          m.isReversed = true;
        });
    },
    createCashClose: async (input) => ({
      ...input,
      id: 'close-1',
      notes: input.notes ?? null,
      createdAt: new Date(),
    }),
    findCashCloses: async () => [],
  };

  const auditRepo: IAuditLogRepository = {
    log: async (input) => ({
      id: 'log-1',
      entityType: input.entityType,
      entityId: input.entityId,
      action: input.action,
      summary: input.summary,
      details: input.details ?? null,
      createdAt: new Date(),
    }),
    findRecent: async () => [],
  };

  return {
    rentalUseCases: new RentalUseCases(
      rentalRepo,
      customerRepo,
      costumeRepo,
      financeRepo,
      auditRepo
    ),
    financeUseCases: new FinanceUseCases(financeRepo, auditRepo),
  };
}

describe('Disfraces Emily POS - Domain & Use Cases', () => {
  it('calcula correctamente el total neto y detecta atrasos', () => {
    expect(calculateNetRentalTotal(20, 5)).toBe(15);
    expect(calculateNetRentalTotal(10, 15)).toBe(0);

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 2);
    expect(
      isRentalOverdue({ status: 'ACTIVE', expectedReturnDate: yesterday })
    ).toBe(true);
    expect(
      isRentalOverdue({ status: 'RETURNED', expectedReturnDate: yesterday })
    ).toBe(false);
  });

  it('crea un alquiler SIN garantía y registra el ingreso financiero', async () => {
    const { rentalUseCases, financeUseCases } = createInMemoryDeps();

    const rental = await rentalUseCases.createRental({
      quickCustomer: {
        fullName: 'María López',
        phone: '0991234567',
        address: 'Av. Cevallos 123',
      },
      costumeName: 'Princesa Elsa',
      category: 'Princesas',
      piecesCount: 4,
      expectedReturnDate: new Date(Date.now() + 86400000),
      rentalPrice: 18,
      paymentMethod: 'CASH',
      hasGuarantee: false,
    });

    expect(rental.contractCode).toBe('ALQ-0001');
    expect(rental.hasGuarantee).toBe(false);
    expect(rental.guaranteeStatus).toBe('NOT_APPLICABLE');

    const summary = await financeUseCases.getSummary();
    expect(summary.totalNetStoreIncome).toBe(18);
    expect(summary.totalGuaranteesHeldNow).toBe(0);
  });

  it('separa ingresos reales de garantías en custodia y los concilia al devolver', async () => {
    const { rentalUseCases, financeUseCases } = createInMemoryDeps();

    const rental = await rentalUseCases.createRental({
      quickCustomer: {
        fullName: 'Carlos Pérez',
        phone: '0987654321',
        address: 'Calle Bolívar 45',
      },
      costumeName: 'Spiderman',
      category: 'Superhéroes',
      piecesCount: 3,
      expectedReturnDate: new Date(Date.now() + 86400000),
      rentalPrice: 15,
      paymentMethod: 'CASH',
      hasGuarantee: true,
      guaranteeType: 'CASH',
      guaranteeAmount: 20,
    });

    let summary = await financeUseCases.getSummary();
    expect(summary.totalNetStoreIncome).toBe(15);
    expect(summary.totalGuaranteesHeldNow).toBe(20);
    expect(summary.cashNetBalance).toBe(35);

    await rentalUseCases.returnRental({
      rentalId: rental.id,
      guaranteeResolution: 'RETURNED',
    });

    summary = await financeUseCases.getSummary();
    expect(summary.totalNetStoreIncome).toBe(15);
    expect(summary.totalGuaranteesHeldNow).toBe(0);
    expect(summary.cashNetBalance).toBe(15);
  });
});
