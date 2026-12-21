import { z } from 'zod';

export const portalPages = {
  admin: [
    ['/auth', 'ലോഗിൻ'], ['/donors', 'ദാതാക്കൾ'], ['/add-donor', 'ദാതാവിനെ ചേർക്കുക'],
    ['/donor/:id', 'ദാതാവിന്റെ വിവരങ്ങൾ'], ['/reports', 'റിപ്പോർട്ട്'], ['/settings', 'ക്രമീകരണങ്ങൾ'], ['/admin/install', 'ഇൻസ്റ്റാൾ'],
  ],
  donor: [
    ['/portal', 'ലോഗിൻ'], ['/portal/home', 'ഹോം'], ['/portal/about', 'സ്ഥാപന വിവരം'],
    ['/portal/donations', 'സംഭാവനകൾ'], ['/portal/gallery', 'ഗാലറി'], ['/portal/initiatives', 'സംരംഭങ്ങൾ'],
    ['/portal/gatherings', 'ആത്മീയ സദസ്സുകൾ'], ['/portal/contacts', 'ബന്ധപ്പെടുക'], ['/portal/dua-request', 'ദുആ അഭ്യർത്ഥന'], ['/portal/install', 'ഇൻസ്റ്റാൾ'],
  ],
  assistant: [['/assistant', 'ലോഗിൻ'], ['/assistant/dua-requests', 'ദുആ അഭ്യർത്ഥനകൾ'], ['/assistant/install', 'ഇൻസ്റ്റാൾ']],
} as const;
export type Portal = keyof typeof portalPages;
const hex = z.string().regex(/^#[0-9a-f]{6}$/i);
export const appearanceStyleSchema = z.object({
  primary: hex, background: hex, text: hex, card: hex,
  fontSize: z.number().int().min(12).max(24),
  buttonSize: z.number().int().min(12).max(24),
  buttonHeight: z.number().int().min(36).max(72),
  radius: z.number().int().min(0).max(32),
  contentWidth: z.number().int().min(320).max(1200),
  model: z.enum(['original', 'soft', 'outlined']),
});
export type AppearanceStyle = z.infer<typeof appearanceStyleSchema>;
export const defaultAppearance: AppearanceStyle = {
  primary: '#2d5a3f', background: '#fafaf8', text: '#202b23', card: '#ffffff',
  fontSize: 16, buttonSize: 14, buttonHeight: 40, radius: 12, contentWidth: 512, model: 'original',
};
const portalSchema = z.object({ style: appearanceStyleSchema.optional(), pages: z.record(appearanceStyleSchema).default({}) });
const configSchema = z.object({ admin: portalSchema, donor: portalSchema, assistant: portalSchema });
export type AppearanceConfig = z.infer<typeof configSchema>;
export const emptyAppearance = (): AppearanceConfig => ({ admin: { pages: {} }, donor: { pages: {} }, assistant: { pages: {} } });
export function parseAppearance(value: string | null | undefined): AppearanceConfig {
  try { return configSchema.parse(JSON.parse(value || '{}')); } catch { return emptyAppearance(); }
}
export function pageIdentity(path: string): { portal: Portal; page: string } {
  if (path === '/portal' || path.startsWith('/portal/')) return { portal: 'donor', page: path };
  if (path === '/assistant' || path.startsWith('/assistant/')) return { portal: 'assistant', page: path };
  return { portal: 'admin', page: /^\/donor\/[^/]+$/.test(path) ? '/donor/:id' : path };
}
export function resolveAppearance(config: AppearanceConfig, path: string) {
  const { portal, page } = pageIdentity(path);
  return config[portal].pages[page] || config[portal].style;
}
function hsl(hex: string): string {
  const values = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = values; const max = Math.max(...values), min = Math.min(...values);
  const l = (max + min) / 2, d = max - min;
  let h = 0, s = 0;
  if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
  return `${h.toFixed(2)} ${(s * 100).toFixed(2)}% ${(l * 100).toFixed(2)}%`;
}
export function appearanceVariables(style: AppearanceStyle): Record<string, string> {
  const rgb = [1, 3, 5].map(i => parseInt(style.primary.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
  const luminance = rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
  return {
    '--primary': hsl(style.primary), '--primary-foreground': luminance > .179 ? '0 0% 0%' : '0 0% 100%',
    '--background': hsl(style.background), '--foreground': hsl(style.text),
    '--card': hsl(style.card), '--card-foreground': hsl(style.text),
    '--popover': hsl(style.card), '--popover-foreground': hsl(style.text),
    '--sidebar-background': hsl(style.primary), '--sidebar-foreground': luminance > .179 ? '0 0% 0%' : '0 0% 100%',
    '--appearance-font': `${style.fontSize}px`, '--appearance-button-font': `${style.buttonSize}px`,
    '--appearance-button-height': `${style.buttonHeight}px`, '--appearance-radius': `${style.radius}px`,
    '--appearance-width': `${style.contentWidth}px`, '--radius': `${style.radius}px`,
  };
}
