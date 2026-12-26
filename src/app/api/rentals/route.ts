import { NextResponse } from 'next/server';
import { RentalFilters } from '@/domain/repositories/IRentalRepository';
import { container } from '@/infrastructure/container';
import { handleApiError, requireAdmin } from '@/app/api/_utils/handleError';

export async function GET(req: Request) {
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    const { searchParams } = new URL(req.url);
    const status = (searchParams.get('status') || 'ALL') as RentalFilters['status'];
    const search = searchParams.get('search') || undefined;
    const category = searchParams.get('category') || undefined;
    const customerId = searchParams.get('customerId') || undefined;
    const fromParam = searchParams.get('from');
    const toParam = searchParams.get('to');

    const rentals = await container.rentalUseCases.listRentals({
      status,
      search,
      category,
      customerId,
      fromDate: fromParam ? new Date(`${fromParam}T00:00:00`) : undefined,
      toDate: toParam ? new Date(`${toParam}T23:59:59.999`) : undefined,
    });
    return NextResponse.json({ rentals });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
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

    const rental = await container.rentalUseCases.createRental({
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
    return NextResponse.json({ rental }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
