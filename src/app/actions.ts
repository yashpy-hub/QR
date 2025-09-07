'use server';

import { regenerateDamagedQrCode } from '@/ai/flows/regenerate-damaged-qr-code';
import type { RegenerateDamagedQrCodeInput } from '@/ai/flows/regenerate-damaged-qr-code';
import { z } from 'zod';

const ActionInputSchema = z.object({
  damagedQrCodeDataUri: z.string(),
});

export async function repairQrCodeAction(input: RegenerateDamagedQrCodeInput) {
  const parsedInput = ActionInputSchema.safeParse(input);
  if (!parsedInput.success) {
    return { success: false, error: 'Invalid input.' };
  }

  try {
    const output = await regenerateDamagedQrCode(parsedInput.data);
    return { success: true, data: output };
  } catch (error) {
    console.error('QR code processing failed:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred.';
    return { success: false, error: `Scan failed: ${errorMessage}` };
  }
}
