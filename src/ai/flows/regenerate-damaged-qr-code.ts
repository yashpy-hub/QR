'use server';
/**
 * @fileOverview This file contains a Genkit flow that detects damaged QR codes and regenerates them using AI.
 *
 * - regenerateDamagedQrCode - A function that takes a damaged QR code image as input and returns a regenerated QR code image.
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
  regeneratedQrCodeDataUri: z
    .string()
    .describe('The regenerated QR code as a data URI.'),
});
export type RegenerateDamagedQrCodeOutput = z.infer<typeof RegenerateDamagedQrCodeOutputSchema>;

export async function regenerateDamagedQrCode(
  input: RegenerateDamagedQrCodeInput
): Promise<RegenerateDamagedQrCodeOutput> {
  return regenerateDamagedQrCodeFlow(input);
}

const regenerateDamagedQrCodePrompt = ai.definePrompt({
  name: 'regenerateDamagedQrCodePrompt',
  input: {schema: RegenerateDamagedQrCodeInputSchema},
  output: {schema: RegenerateDamagedQrCodeOutputSchema},
  prompt: `You are an expert in repairing damaged QR codes. Analyze the provided image of the damaged QR code.
Your task is to meticulously reconstruct the QR code to make it scannable.
The output should be a clear, valid, and accurate QR code that reflects the original data.
Pay close attention to restoring the patterns, alignment, and quiet zones.
Return ONLY the regenerated QR code image. Do not add any text or explanation.`,
  model: 'googleai/gemini-2.5-flash-image-preview',
  config: {
    responseModalities: ['IMAGE'],
    responseMimeType: 'image/png',
  },
});

const regenerateDamagedQrCodeFlow = ai.defineFlow(
  {
    name: 'regenerateDamagedQrCodeFlow',
    inputSchema: RegenerateDamagedQrCodeInputSchema,
    outputSchema: RegenerateDamagedQrCodeOutputSchema,
  },
  async input => {
    const {media} = await regenerateDamagedQrCodePrompt(input);
    if (!media || !media.url) {
      throw new Error('Image generation failed to produce a result.');
    }
    return {regeneratedQrCodeDataUri: media.url};
  }
);
