import { GoogleGenAI } from '@google/genai';
import {
  IAIRentalParser,
  ParsedRentalDraft,
} from '@/application/services/IAIRentalParser';
import { DomainError } from '@/domain/errors/DomainError';

const SYSTEM_PROMPT = `Eres un asistente para una tienda de alquiler de disfraces llamada "Disfraces Emily".
Extrae los datos de un alquiler a partir de un chat de WhatsApp, texto copiado o una foto/captura de pantalla (chat o cuaderno escrito a mano).
Devuelve ÚNICAMENTE un JSON válido (sin markdown ni explicaciones extra) con esta estructura exacta, omitiendo o dejando null los campos que no aparezcan:
{
  "customerName": string | null,
  "phone": string | null,
  "documentId": string | null,
  "address": string | null,
  "items": [
    {
      "costumeName": string,
      "category": string | null,
      "piecesCount": number | null,
      "piecesDetail": string | null,
      "unitPrice": number | null
    }
  ],
  "costumeName": string | null,
  "category": string | null,
  "piecesCount": number | null,
  "piecesDetail": string | null,
  "rentalPrice": number | null,
  "paymentMethod": "CASH" | "TRANSFER" | "CARD" | "OTHER" | null,
  "hasGuarantee": boolean,
  "guaranteeType": "NONE" | "CASH" | "CEDULA" | "PAPELETA" | "PASAPORTE",
  "guaranteeAmount": number | null,
  "guaranteeDescription": string | null,
  "expectedReturnDate": "YYYY-MM-DD" | null,
  "notes": string | null,
  "confidenceNote": string
}`;

export class GeminiRentalParser implements IAIRentalParser {
  async parseFromInput(input: {
    text?: string;
    imageBase64?: string;
    mimeType?: string;
  }): Promise<ParsedRentalDraft> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new DomainError(
        'Falta configurar GEMINI_API_KEY en las variables de entorno para usar el lector de WhatsApp/Fotos.',
        'AI_NOT_CONFIGURED'
      );
    }

    const ai = new GoogleGenAI({ apiKey });
    const parts: Array<
      | { text: string }
      | { inlineData: { data: string; mimeType: string } }
    > = [{ text: SYSTEM_PROMPT }];

    if (input.text) {
      parts.push({
        text: `Texto del chat o nota:\n"""\n${input.text}\n"""`,
      });
    }

    if (input.imageBase64) {
      const cleanedBase64 = input.imageBase64.replace(/^data:image\/\w+;base64,/, '');
      parts.push({
        inlineData: {
          data: cleanedBase64,
          mimeType: input.mimeType || 'image/jpeg',
        },
      });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{ role: 'user', parts }],
      config: {
        responseMimeType: 'application/json',
        temperature: 0.1,
      },
    });

    const rawText = response.text?.trim() || '{}';
    try {
      const parsed = JSON.parse(rawText) as ParsedRentalDraft;
      return parsed;
    } catch {
      throw new DomainError(
        'La IA no pudo interpretar el formato del mensaje. Intenta con una foto más clara o pega el texto.',
        'AI_PARSE_ERROR'
      );
    }
  }
}
