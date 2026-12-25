import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import HomeImagesManager from './HomeImagesManager';
const mocks = vi.hoisted(() => ({ upload: vi.fn(), upsert: vi.fn(), remove: vi.fn(), toast: vi.fn(), images: { home_campus_url: 'https://example.test/old.jpg' } }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: mocks.toast }) }));
vi.mock('@/hooks/useHomeImages', async importOriginal => ({ ...await importOriginal<typeof import('@/hooks/useHomeImages')>(), useHomeImages: () => ({ data: mocks.images, isLoading: false, isError: false, refetch: vi.fn() }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  from: () => ({ upsert: mocks.upsert }),
  storage: { from: () => ({ upload: mocks.upload, remove: mocks.remove, getPublicUrl: () => ({ data: { publicUrl: 'https://example.test/new.jpg' } }) }) },
} }));
function setup() { render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}><HomeImagesManager /></QueryClientProvider>); }
beforeEach(() => { vi.clearAllMocks(); mocks.upload.mockResolvedValue({ error: null }); mocks.upsert.mockResolvedValue({ error: null }); mocks.remove.mockResolvedValue({ error: null }); });
describe('home image saving', () => {
  it('persists an uploaded campus image in its own setting', async () => {
    setup(); fireEvent.change(screen.getByLabelText('ഹോം ചിത്രം തിരഞ്ഞെടുക്കുക'), { target: { files: [new File(['image'], 'campus.png', { type: 'image/png' })] } });
    await waitFor(() => expect(mocks.upsert).toHaveBeenCalledWith({ key: 'home_campus_url', value: 'https://example.test/new.jpg' }, { onConflict: 'key' }));
    await waitFor(() => expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({ title: 'ഹോം ചിത്രം സേവ് ചെയ്തു' })));
  });
  it('never changes the saved image when an upload fails', async () => {
    mocks.upload.mockResolvedValue({ error: new Error('failed') }); setup();
    fireEvent.change(screen.getByLabelText('ഹോം ചിത്രം തിരഞ്ഞെടുക്കുക'), { target: { files: [new File(['image'], 'campus.png', { type: 'image/png' })] } });
    await waitFor(() => expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({ variant: 'destructive' })));
    expect(mocks.upsert).not.toHaveBeenCalled();
  });
  it('removes only the new upload when saving its setting fails', async () => {
    mocks.upsert.mockResolvedValue({ error: new Error('failed') }); setup();
    fireEvent.change(screen.getByLabelText('ഹോം ചിത്രം തിരഞ്ഞെടുക്കുക'), { target: { files: [new File(['image'], 'campus.png', { type: 'image/png' })] } });
    await waitFor(() => expect(mocks.remove).toHaveBeenCalledWith([expect.stringMatching(/^home\/home_campus_url\//)]));
    expect(mocks.remove).not.toHaveBeenCalledWith(['https://example.test/old.jpg']);
  });
  it('can restore the bundled default without uploading anything', async () => {
    setup(); fireEvent.click(screen.getByRole('button', { name: 'പഴയ ചിത്രം തിരിച്ചെടുക്കുക' }));
    await waitFor(() => expect(mocks.upsert).toHaveBeenCalledWith({ key: 'home_campus_url', value: '' }, { onConflict: 'key' }));
    expect(mocks.upload).not.toHaveBeenCalled();
  });
  it('saves the selected width and height together', async () => {
    setup();
    fireEvent.change(screen.getByLabelText('ചിത്രത്തിന്റെ വീതി (px)'), { target: { value: '360' } });
    fireEvent.change(screen.getByLabelText('ചിത്രത്തിന്റെ ഉയരം (px)'), { target: { value: '240' } });
    fireEvent.click(screen.getByRole('button', { name: 'ചിത്രത്തിന്റെ അളവ് സേവ് ചെയ്യുക' }));
    await waitFor(() => expect(mocks.upsert).toHaveBeenCalledWith({ key: 'home_image_size', value: JSON.stringify({ width: 360, height: 240 }) }, { onConflict: 'key' }));
  });

});
