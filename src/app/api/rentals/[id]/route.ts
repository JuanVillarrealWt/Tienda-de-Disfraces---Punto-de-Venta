import { NextResponse } from 'next/server';
import { container } from '@/infrastructure/container';
import { handleApiError, requireAdmin } from '@/app/api/_utils/handleError';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    const { id } = await context.params;
    const body = await req.json();
    const items = Array.isArray(body.items)
      ? body.items.map((item: Record<string, unknown>) => ({
          costumeId: (item.costumeId as string) || null,
          costumeName: String(item.costumeName || ''),
          category: (item.category as string) || 'General',
          piecesCount: Number(item.piecesCount || 1),
          piecesDetail: (item.piecesDetail as string) || null,
          unitPrice: Number(item.unitPrice || 0),
        }))
      : undefined;

    const rental = await container.rentalUseCases.updateRental(id, {
      ...body,
      items,
      piecesCount: Number(body.piecesCount || 0),
      rentalPrice: Number(body.rentalPrice || 0),
      discount: Number(body.discount || 0),
      paidAmount: body.paidAmount !== undefined ? Number(body.paidAmount) : undefined,
      guaranteeAmount: Number(body.guaranteeAmount || 0),
      isReservation: Boolean(body.isReservation),
      pickupDate: body.pickupDate ? new Date(body.pickupDate) : null,
      expectedReturnDate: new Date(body.expectedReturnDate),
    });
    return NextResponse.json({ rental });
  } catch (error) {
    return handleApiError(error);
  }
}
