import { NextResponse } from 'next/server';
import { MovementType, PaymentMethod } from '@/domain/entities/types';
import { container } from '@/infrastructure/container';
import { handleApiError, requireAdmin } from '@/app/api/_utils/handleError';

export async function GET(req: Request) {
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    const { searchParams } = new URL(req.url);
    const fromParam = searchParams.get('from');
    const toParam = searchParams.get('to');
    const typeParam = searchParams.get('type') as MovementType | null;
    const methodParam = searchParams.get('paymentMethod') as PaymentMethod | null;

    const filters = {
      fromDate: fromParam ? new Date(`${fromParam}T00:00:00`) : undefined,
      toDate: toParam ? new Date(`${toParam}T23:59:59`) : undefined,
      type: typeParam || undefined,
      paymentMethod: methodParam || undefined,
    };

    const [summary, movements, cashCloses, auditLogs] = await Promise.all([
      container.financeUseCases.getSummary(filters),
      container.financeUseCases.listMovements(filters),
      container.financeUseCases.listCashCloses(15),
      container.financeUseCases.listAuditLogs(50),
    ]);

    return NextResponse.json({ summary, movements, cashCloses, auditLogs });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    const body = await req.json();

    if (body.action === 'EXPENSE') {
      const movement = await container.financeUseCases.recordExpense({
        amount: Number(body.amount),
        concept: body.concept,
        paymentMethod: body.paymentMethod || 'CASH',
        notes: body.notes,
      });
      return NextResponse.json({ movement }, { status: 201 });
    }

    if (body.action === 'CASH_CLOSE') {
      const close = await container.financeUseCases.closeCashRegister({
        openingBalance: Number(body.openingBalance || 0),
        countedCashBalance: Number(body.countedCashBalance || 0),
        notes: body.notes,
      });
      return NextResponse.json({ close }, { status: 201 });
    }

    return NextResponse.json({ error: 'Acción financiera no válida.' }, { status: 400 });
  } catch (error) {
    return handleApiError(error);
  }
}
