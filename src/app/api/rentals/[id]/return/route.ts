import { NextResponse } from 'next/server';
import { container } from '@/infrastructure/container';
import { handleApiError, requireAdmin } from '@/app/api/_utils/handleError';

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    const { id } = await context.params;
    const body = await req.json();
    const rental = await container.rentalUseCases.returnRental({
      rentalId: id,
      returnedItemIds: Array.isArray(body.returnedItemIds) ? body.returnedItemIds : undefined,
      additionalPayment: Number(body.additionalPayment || 0),
      lateFee: Number(body.lateFee || 0),
      damageFee: Number(body.damageFee || 0),
      feePaymentMethod: body.feePaymentMethod || 'CASH',
      guaranteeResolution: body.guaranteeResolution || 'RETURNED',
      notes: body.notes,
    });
    return NextResponse.json({ rental });
  } catch (error) {
    return handleApiError(error);
  }
}
