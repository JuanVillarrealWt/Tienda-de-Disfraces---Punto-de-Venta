import { ValidationError } from '@/domain/errors/DomainError';
import {
  IAIRentalParser,
  ParsedRentalDraft,
} from '@/application/services/IAIRentalParser';

export class ParseRentalFromChatUseCase {
  constructor(private readonly aiParser: IAIRentalParser) {}

  async execute(input: {
    text?: string;
    imageBase64?: string;
    mimeType?: string;
  }): Promise<ParsedRentalDraft> {
    const hasText = Boolean(input.text?.trim());
    const hasImage = Boolean(input.imageBase64?.trim());

    if (!hasText && !hasImage) {
      throw new ValidationError(
        'Pega el texto del chat de WhatsApp o sube una foto/captura para que la IA lo lea.'
      );
    }

    return this.aiParser.parseFromInput({
      text: input.text?.trim(),
      imageBase64: input.imageBase64,
      mimeType: input.mimeType,
    });
  }
}
