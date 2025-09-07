'use server';
/**
 * @fileOverview This file contains a Genkit flow that detects damaged QR codes and regenerates them.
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

const repairPrompt = ai.definePrompt({
  name: 'repairQrCodePrompt',
  input: {schema: RegenerateDamagedQrCodeInputSchema},
  output: {schema: RegenerateDamagedQrCodeOutputSchema},
  prompt: `You are an expert in repairing and decoding QR codes. Your task is to analyze the provided image of a QR code, which may be damaged, and extract the data it contains.

  You must respond with only the decoded data. Do not include any additional text, explanation, or formatting.
  
  Image: {{media url=damagedQrCodeDataUri}}`,
});

const regenerateDamagedQrCodeFlow = ai.defineFlow(
  {
    name: 'regenerateDamagedQrCodeFlow',
    inputSchema: RegenerateDamagedQrCodeInputSchema,
    outputSchema: RegenerateDamagedQrCodeOutputSchema,
  },
  async (input: RegenerateDamagedQrCodeInput) => {
    try {
        const { output } = await repairPrompt(input);
        if (output?.decodedData) {
            return output;
        }
        throw new Error('Failed to decode QR code.');
    } catch (error) {
      console.error("Error in regenerateDamagedQrCodeFlow:", error);
      if (error instanceof Error) {
        throw new Error(`Failed to process QR code: ${error.message}`);
      }
      throw new Error('An unknown error occurred while processing the QR code.');
    }
  }
);
