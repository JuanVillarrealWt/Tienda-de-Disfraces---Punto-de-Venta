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
      const id = `rent-${rentals.length + 1}`;
      const r: Rental = {
        ...input,
        id,
        costumeId: input.costumeId ?? null,
        piecesDetail: input.piecesDetail ?? null,
        guaranteeDescription: input.guaranteeDescription ?? null,
        notes: input.notes ?? null,
        pickupDate: input.pickupDate ?? null,
        actualReturnDate: null,
        additionalCharges: 0,
        status: input.status ?? 'ACTIVE',
        createdAt: new Date(),
        updatedAt: new Date(),
        items: input.items?.map((item, idx) => ({
          id: `${id}-item-${idx + 1}`,
          rentalId: id,
          costumeId: item.costumeId ?? null,
          costumeName: item.costumeName,
          category: item.category,
          piecesCount: item.piecesCount,
          piecesDetail: item.piecesDetail ?? null,
          unitPrice: item.unitPrice,
          returned: false,
          returnedAt: null,
          createdAt: new Date(),
        })),
      };
      rentals.push(r);
      return r;
    },
    update: async (id, input) => {
      const r = rentals.find((x) => x.id === id)!;
      Object.assign(r, {
        ...input,
        costumeId: input.costumeId ?? null,
        piecesDetail: input.piecesDetail ?? null,
        guaranteeDescription: input.guaranteeDescription ?? null,
        notes: input.notes ?? null,
        pickupDate: input.pickupDate ?? null,
        items: input.items?.map((item, idx) => ({
          id: `${id}-item-${idx + 1}`,
          rentalId: id,
          costumeId: item.costumeId ?? null,
          costumeName: item.costumeName,
          category: item.category,
          piecesCount: item.piecesCount,
          piecesDetail: item.piecesDetail ?? null,
          unitPrice: item.unitPrice,
          returned: false,
          returnedAt: null,
          createdAt: new Date(),
        })),
      });
      return r;
    },
    markPickedUp: async (id, input) => {
      const r = rentals.find((x) => x.id === id)!;
      r.status = 'ACTIVE';
      r.pickupDate = input.pickupDate;
      if (input.paidAmount !== undefined) r.paidAmount = input.paidAmount;
      r.hasGuarantee = input.hasGuarantee;
      r.guaranteeType = input.guaranteeType;
      r.guaranteeAmount = input.guaranteeAmount;
      r.guaranteeDescription = input.guaranteeDescription ?? null;
      r.guaranteeStatus = input.guaranteeStatus;
      return r;
    },
    markReturned: async (id, input) => {
      const r = rentals.find((x) => x.id === id)!;
      if (r.items && input.returnedItemIds) {
        const set = new Set(input.returnedItemIds);
        r.items.forEach((it) => {
          if (set.has(it.id)) {
            it.returned = true;
            it.returnedAt = input.actualReturnDate;
          }
        });
      }
      if (input.markAllReturned) {
        r.status = 'RETURNED';
        r.actualReturnDate = input.actualReturnDate;
      }
      if (input.paidAmount !== undefined) r.paidAmount = input.paidAmount;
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

  it('permite alquilar varios disfraces en un solo registro y suma piezas y precio', async () => {
    const { rentalUseCases, financeUseCases } = createInMemoryDeps();

    const rental = await rentalUseCases.createRental({
      quickCustomer: {
        fullName: 'Lucía Gómez',
        phone: '0990001122',
        address: 'Sector Ficoa',
      },
      items: [
        {
          costumeName: 'Batman',
          category: 'Superhéroes',
          piecesCount: 4,
          unitPrice: 15,
        },
        {
          costumeName: 'Mujer Maravilla',
          category: 'Superhéroes',
          piecesCount: 3,
          unitPrice: 18,
        },
      ],
      expectedReturnDate: new Date(Date.now() + 86400000),
      rentalPrice: 0, // debe sumar automáticamente 15 + 18 = 33
      paymentMethod: 'TRANSFER',
      hasGuarantee: false,
    });

    expect(rental.piecesCount).toBe(7);
    expect(rental.totalCharged).toBe(33);
    expect(rental.costumeName).toBe('Batman + Mujer Maravilla');

    const summary = await financeUseCases.getSummary();
    expect(summary.totalNetStoreIncome).toBe(33);
  });

  it('soporta reserva pagada hoy, retiro otro día con garantía y posterior devolución', async () => {
    const { rentalUseCases, financeUseCases } = createInMemoryDeps();

    const reserved = await rentalUseCases.createRental({
      quickCustomer: {
        fullName: 'Ana Torres',
        phone: '0981112233',
        address: 'Av. Los Shyris',
      },
      costumeName: 'Catrina',
      piecesCount: 5,
      isReservation: true,
      pickupDate: new Date(Date.now() + 86400000),
      expectedReturnDate: new Date(Date.now() + 2 * 86400000),
      rentalPrice: 25,
      paymentMethod: 'TRANSFER',
      hasGuarantee: false,
    });

    expect(reserved.status).toBe('RESERVED');
    expect(reserved.hasGuarantee).toBe(false);

    // El día que retira deja $20 de garantía en efectivo
    const pickedUp = await rentalUseCases.pickupRental({
      rentalId: reserved.id,
      hasGuarantee: true,
      guaranteeType: 'CASH',
      guaranteeAmount: 20,
    });

    expect(pickedUp.status).toBe('ACTIVE');
    expect(pickedUp.guaranteeStatus).toBe('HELD');

    let summary = await financeUseCases.getSummary();
    expect(summary.totalNetStoreIncome).toBe(25);
    expect(summary.totalGuaranteesHeldNow).toBe(20);

    await rentalUseCases.returnRental({
      rentalId: reserved.id,
      guaranteeResolution: 'RETURNED',
    });

    summary = await financeUseCases.getSummary();
    expect(summary.totalGuaranteesHeldNow).toBe(0);
  });

  it('permite garantía con Cédula, Papeleta o Pasaporte sin escribir descripción', async () => {
    const { rentalUseCases } = createInMemoryDeps();

    const rental = await rentalUseCases.createRental({
      quickCustomer: {
        fullName: 'Pedro Ruiz',
        phone: '0995556677',
        address: 'Centro',
      },
      costumeName: 'Pirata',
      piecesCount: 3,
      expectedReturnDate: new Date(Date.now() + 86400000),
      rentalPrice: 12,
      paymentMethod: 'CASH',
      hasGuarantee: true,
      guaranteeType: 'CEDULA',
    });

    expect(rental.guaranteeType).toBe('CEDULA');
    expect(rental.guaranteeDescription).toBe('Cédula');
    expect(rental.guaranteeStatus).toBe('HELD');
  });

  it('soporta abono parcial, edición de pedido y garantía Otros (carnet)', async () => {
    const { rentalUseCases, financeUseCases } = createInMemoryDeps();

    const created = await rentalUseCases.createRental({
      quickCustomer: {
        fullName: 'Luis Mora',
        phone: '0998887766',
        address: 'Ingahurco',
      },
      costumeName: 'Vampiro',
      piecesCount: 3,
      expectedReturnDate: new Date(Date.now() + 86400000),
      rentalPrice: 20,
      paidAmount: 10,
      paymentMethod: 'CASH',
      hasGuarantee: true,
      guaranteeType: 'OBJECT',
      guaranteeDescription: 'Carnet de cooperativa',
    });

    expect(created.paidAmount).toBe(10);
    expect(created.totalCharged).toBe(20);
    expect(created.guaranteeDescription).toBe('Carnet de cooperativa');

    let summary = await financeUseCases.getSummary();
    expect(summary.totalNetStoreIncome).toBe(10);

    // Editar pedido para corregir precio a 25
    const edited = await rentalUseCases.updateRental(created.id, {
      costumeName: 'Vampiro + Capa',
      piecesCount: 4,
      expectedReturnDate: new Date(Date.now() + 86400000),
      rentalPrice: 25,
      paidAmount: 10,
      paymentMethod: 'CASH',
      hasGuarantee: true,
      guaranteeType: 'OBJECT',
      guaranteeDescription: 'Carnet de cooperativa',
    });

    expect(edited.costumeName).toBe('Vampiro + Capa');
    expect(edited.totalCharged).toBe(25);

    // Al devolver paga los $15 restantes
    await rentalUseCases.returnRental({
      rentalId: created.id,
      additionalPayment: 15,
      guaranteeResolution: 'RETURNED',
    });

    summary = await financeUseCases.getSummary();
    expect(summary.totalNetStoreIncome).toBe(25);
  });

  it('permite devolución parcial de trajes en un pedido manteniendo el pedido activo hasta devolver todos', async () => {
    const { rentalUseCases } = createInMemoryDeps();

    const rental = await rentalUseCases.createRental({
      quickCustomer: {
        fullName: 'Sofía Castro',
        phone: '0991112244',
        address: 'Miraflores',
      },
      items: [
        { costumeName: 'Hada', piecesCount: 3, unitPrice: 12 },
        { costumeName: 'Pirata', piecesCount: 4, unitPrice: 15 },
      ],
      expectedReturnDate: new Date(Date.now() + 86400000),
      rentalPrice: 27,
      paymentMethod: 'CASH',
      hasGuarantee: true,
      guaranteeType: 'CEDULA',
    });

    const firstId = rental.items![0].id;
    const secondId = rental.items![1].id;

    // Devuelve solo el primer traje
    const partial = await rentalUseCases.returnRental({
      rentalId: rental.id,
      returnedItemIds: [firstId],
      guaranteeResolution: 'RETURNED',
    });

    expect(partial.status).toBe('ACTIVE');
    expect(partial.guaranteeStatus).toBe('HELD');
    expect(partial.items![0].returned).toBe(true);
    expect(partial.items![1].returned).toBe(false);

    // Devuelve el segundo traje
    const completed = await rentalUseCases.returnRental({
      rentalId: rental.id,
      returnedItemIds: [secondId],
      guaranteeResolution: 'RETURNED',
    });

    expect(completed.status).toBe('RETURNED');
    expect(completed.guaranteeStatus).toBe('RETURNED');
    expect(completed.items![1].returned).toBe(true);
  });
});
