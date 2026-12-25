import { z } from 'zod';
export const homeImageSizeSchema = z.object({ width: z.number().int().min(80).max(1000), height: z.number().int().min(80).max(1000) });
export const defaultHomeImageSize = { width: 480, height: 320 };
export function parseHomeImageSize(value?: string | null) {
  try { const parsed = homeImageSizeSchema.parse(JSON.parse(value || '')); return { width: parsed.width!, height: parsed.height! }; } catch { return defaultHomeImageSize; }
}
