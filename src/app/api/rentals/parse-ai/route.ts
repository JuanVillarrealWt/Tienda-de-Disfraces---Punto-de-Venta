import { NextResponse } from 'next/server';
import { container } from '@/infrastructure/container';
import { handleApiError, requireAdmin } from '@/app/api/_utils/handleError';

export async function POST(req: Request) {
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    const body = (await req.json()) as {
      text?: string;
      imageBase64?: string;
      mimeType?: string;
    };
    const draft = await container.parseRentalUseCase.execute(body);
    return NextResponse.json({ draft });
  } catch (error) {
    return handleApiError(error);
  }
}
