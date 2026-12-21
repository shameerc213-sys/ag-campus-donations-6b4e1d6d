import { z } from 'zod';
export const homePageOptions = [
  ['/portal/initiatives', 'സംരംഭങ്ങൾ'], ['/portal/gatherings', 'ആത്മീയ സദസ്സുകൾ'], ['/portal/contacts', 'ബന്ധപ്പെടുക'],
  ['/portal/dua-request', 'ദുആ അഭ്യർത്ഥന'], ['/portal/about', 'സ്ഥാപന വിവരം'], ['/portal/gallery', 'ഗാലറി'], ['/portal/donations', 'സംഭാവനകൾ'],
] as const;
const targets = homePageOptions.map(([path]) => path) as [string, ...string[]];
const color = z.string().regex(/^#[0-9a-f]{6}$/i);
const base = z.object({
  id: z.string().min(1).max(100), label: z.string().min(1).max(150), labelEn: z.string().max(150), enabled: z.boolean(),
  target: z.enum(targets), kind: z.enum(['page', 'custom']), side: z.enum(['none', 'left', 'right', 'top', 'bottom']),
  background: color, color, size: z.number().int().min(12).max(28), height: z.number().int().min(40).max(160), radius: z.number().int().min(0).max(40),
  span: z.enum(['1', '2']), content: z.string().max(20000), image: z.union([z.literal(''), z.string().url().startsWith('https://')]),
});
export const homeButtonSchema = base.extend({ children: z.array(base).max(50) });
export type HomeButton = z.infer<typeof homeButtonSchema>;
export type ChildButton = z.infer<typeof base>;
export function newHomeButton(id: string): HomeButton {
  return { id, label: 'പുതിയ ബട്ടൺ', labelEn: '', enabled: true, target: '/portal/initiatives', kind: 'custom', side: 'right', background: '#ffffff', color: '#202b23', size: 14, height: 64, radius: 12, span: '1', content: '', image: '', children: [] };
}
export function defaultHomeButtons(): HomeButton[] {
  return homePageOptions.slice(0, 4).map(([target, label], i) => ({ ...newHomeButton(`default-${i}`), label, labelEn: ['AG Initiatives', 'Spiritual Gatherings', 'Contact Numbers', 'Dua Request'][i], kind: 'page', side: 'none', target }));
}
export function parseHomeButtons(value: string | null | undefined): HomeButton[] {
  if (!value) return defaultHomeButtons();
  try { return z.array(homeButtonSchema).max(100).parse(JSON.parse(value)); } catch { return defaultHomeButtons(); }
}
export function moveHomeButton(buttons: HomeButton[], index: number, offset: number) {
  const next = [...buttons], destination = index + offset;
  if (index < 0 || index >= next.length || destination < 0 || destination >= next.length) return next;
  [next[index], next[destination]] = [next[destination], next[index]];
  return next;
}
