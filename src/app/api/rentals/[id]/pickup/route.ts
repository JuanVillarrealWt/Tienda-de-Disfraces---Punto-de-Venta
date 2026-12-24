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
    const rental = await container.rentalUseCases.pickupRental({
      rentalId: id,
      additionalPayment: Number(body.additionalPayment || 0),
      paymentMethod: body.paymentMethod || 'CASH',
      hasGuarantee: Boolean(body.hasGuarantee),
      guaranteeType: body.guaranteeType || 'NONE',
      guaranteeAmount: Number(body.guaranteeAmount || 0),
      guaranteeDescription: body.guaranteeDescription || null,
      notes: body.notes,
    });
    return NextResponse.json({ rental });
  } catch (error) {
    return handleApiError(error);
  }
}
