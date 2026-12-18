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

    const rentals = await container.rentalUseCases.listRentals({
      status,
      search,
      category,
      customerId,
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
    const rental = await container.rentalUseCases.createRental({
      ...body,
      piecesCount: Number(body.piecesCount),
      rentalPrice: Number(body.rentalPrice),
      discount: Number(body.discount || 0),
      guaranteeAmount: Number(body.guaranteeAmount || 0),
      expectedReturnDate: new Date(body.expectedReturnDate),
    });
    return NextResponse.json({ rental }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
