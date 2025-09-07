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
  prompt: [
    {
      media: {url: '{{damagedQrCodeDataUri}}'},
    },
    {
      text: 'You are an expert in repairing damaged QR codes. Please analyze the provided image of the damaged QR code and regenerate it so that it can be scanned successfully. Ensure the regenerated QR code is clear and accurate.',
    },
  ],
  model: 'googleai/gemini-2.5-flash-image-preview',
  config: {
    responseModalities: ['TEXT', 'IMAGE'],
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
    return {regeneratedQrCodeDataUri: media!.url!};
  }
);
