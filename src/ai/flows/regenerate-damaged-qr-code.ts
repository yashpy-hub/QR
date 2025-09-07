'use server';
/**
 * @fileOverview This file contains a Genkit flow that detects damaged QR codes and regenerates them using a third-party API.
 *
 * - regenerateDamagedQrCode - A function that takes a damaged QR code image as input and returns the decoded data.
 * - RegenerateDamagedQrCodeInput - The input type for the regenerateDamagedQrCode function.
 * - RegenerateDamagedQrCodeOutput - The return type for the regenerateDamagedQrCode function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const RegenerateDamagedQrCodeInputSchema = z.object({
  damagedQrCodeDataUri: z
    .string()
    .describe(
      "A photo of a damaged QR code, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type RegenerateDamagedQrCodeInput = z.infer<typeof RegenerateDamagedQrCodeInputSchema>;

const RegenerateDamagedQrCodeOutputSchema = z.object({
  decodedData: z.string().describe('The data decoded from the QR code.'),
});
export type RegenerateDamagedQrCodeOutput = z.infer<typeof RegenerateDamagedQrCodeOutputSchema>;

export async function regenerateDamagedQrCode(
  input: RegenerateDamagedQrCodeInput
): Promise<RegenerateDamagedQrCodeOutput> {
  return regenerateDamagedQrCodeFlow(input);
}

const regenerateDamagedQrCodeFlow = ai.defineFlow(
  {
    name: 'regenerateDamagedQrCodeFlow',
    inputSchema: RegenerateDamagedQrCodeInputSchema,
    outputSchema: RegenerateDamagedQrCodeOutputSchema,
  },
  async (input: RegenerateDamagedQrCodeInput) => {
    try {
      const b64Data = input.damagedQrCodeDataUri.split(',')[1];
      const fileBuffer = Buffer.from(b64Data, 'base64');
      
      const formData = new FormData();
      formData.append('file', new Blob([fileBuffer]));

      const response = await fetch('http://api.qrserver.com/v1/read-qr-code/', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`QR Server API failed with status ${response.status}: ${errorText}`);
      }

      const result = await response.json();
      
      if (result && result.length > 0 && result[0].symbol.length > 0 && result[0].symbol[0].data) {
        return { decodedData: result[0].symbol[0].data };
      } else if (result && result.length > 0 && result[0].symbol.length > 0 && result[0].symbol[0].error) {
        throw new Error(`Failed to decode QR code: ${result[0].symbol[0].error}`);
      }
       else {
        throw new Error('Failed to decode QR code. No data found.');
      }

    } catch (error) {
      console.error("Error in regenerateDamagedQrCodeFlow:", error);
      if (error instanceof Error) {
        throw new Error(`Failed to process QR code: ${error.message}`);
      }
      throw new Error('An unknown error occurred while processing the QR code.');
    }
  }
);
