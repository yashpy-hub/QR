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
  model: 'googleai/gemini-2.5-flash-image-preview',
  prompt: `You are an expert in image processing and QR code decoding. Your task is to analyze the provided image, which may be of low quality, blurry, or damaged.

First, perform a high-quality "super-resolution" enhancement on the QR code in the image to make it sharp and clear, similar to what Real-ESRGAN would do.
Then, meticulously decode the enhanced QR code to extract the exact data it contains.

You must respond with only the raw, decoded data. Do not include any additional text, explanations, or any form of markdown formatting.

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
        const { text } = await repairPrompt(input);
        const decodedData = text.trim();
        if (decodedData) {
            return { decodedData };
        }
        throw new Error('Could not find/read QR Code.');
    } catch (error) {
      console.error("Error in regenerateDamagedQrCodeFlow:", error);
      if (error instanceof Error) {
        throw new Error(`Failed to decode QR code: ${error.message}`);
      }
      throw new Error('An unknown error occurred while processing the QR code.');
    }
  }
);
