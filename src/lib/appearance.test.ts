import { describe, expect, it } from 'vitest';
import { appearanceVariables, defaultAppearance, emptyAppearance, parseAppearance, resolveAppearance } from './appearance';
import { defaultHomeButtons, moveHomeButton, newHomeButton, parseHomeButtons } from './homeButtons';

describe('admin appearance settings', () => {
  it('keeps each portal independent', () => {
    const config = emptyAppearance(); config.donor.style = { ...defaultAppearance, primary: '#112233' };
    expect(resolveAppearance(config, '/portal/home')?.primary).toBe('#112233');
    expect(resolveAppearance(config, '/assistant')).toBeUndefined();
    expect(resolveAppearance(config, '/donors')).toBeUndefined();
  });
  it('uses a page override before the portal default', () => {
    const config = emptyAppearance(); config.admin.style = defaultAppearance;
    config.admin.pages['/donor/:id'] = { ...defaultAppearance, fontSize: 20 };
    expect(resolveAppearance(config, '/donor/test-id')?.fontSize).toBe(20);
    expect(resolveAppearance(config, '/reports')?.fontSize).toBe(16);
  });
  it('rejects unsafe color values and excessive sizes', () => {
    const config = emptyAppearance(); config.donor.style = { ...defaultAppearance, fontSize: 999 };
    expect(parseAppearance(JSON.stringify(config))).toEqual(emptyAppearance());
    config.donor.style = { ...defaultAppearance, primary: 'url(https://example.org)' };
    expect(parseAppearance(JSON.stringify(config))).toEqual(emptyAppearance());
  });
  it('sets readable primary foreground colors', () => {
    expect(appearanceVariables({ ...defaultAppearance, primary: '#ffffff' })['--primary-foreground']).toBe('0 0% 0%');
    expect(appearanceVariables({ ...defaultAppearance, primary: '#000000' })['--primary-foreground']).toBe('0 0% 100%');
  });
});
describe('home button configuration', () => {
  it('saves both custom content and child buttons with the chosen directions', () => {
    const button = { ...newHomeButton('parent'), label: 'പരിപാടി', content: 'വിവരങ്ങൾ', side: 'bottom', children: [{ ...newHomeButton('child'), kind: 'page', target: '/portal/contacts', side: 'left' }] };
    const saved = parseHomeButtons(JSON.stringify([button]));
    expect(saved[0].side).toBe('bottom'); expect(saved[0].content).toBe('വിവരങ്ങൾ');
    expect(saved[0].children[0].target).toBe('/portal/contacts'); expect(saved[0].children[0].side).toBe('left');
  });
  it('does not allow buttons to open another portal', () => {
    const button = { ...newHomeButton('unsafe'), target: '/settings' };
    expect(parseHomeButtons(JSON.stringify([button]))).toEqual(defaultHomeButtons());
  });
  it('retains intentionally hidden buttons and an intentionally empty home grid', () => {
    const button = { ...newHomeButton('hidden'), enabled: false };
    expect(parseHomeButtons(JSON.stringify([button]))[0].enabled).toBe(false);
    expect(parseHomeButtons('[]')).toEqual([]);
  });
  it('reorders buttons without losing them', () => {
    const buttons = defaultHomeButtons(); const moved = moveHomeButton(buttons, 0, 1);
    expect(moved.map(b => b.id)).toEqual(['default-1', 'default-0', 'default-2', 'default-3']);
    expect(buttons[0].id).toBe('default-0');
    expect(moveHomeButton(buttons, 0, -1)).toEqual(buttons);
  });
});
