import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { homeImageSlots, homeImagesQueryKey, useHomeImages } from '@/hooks/useHomeImages';
import { defaultHomeImageSize, homeImageSizeSchema, parseHomeImageSize } from '@/lib/homeImage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Image, RotateCcw, Upload } from 'lucide-react';

export default function HomeImagesManager() {
  const { data = {}, isLoading, isError, refetch } = useHomeImages();
  const [size, setSize] = useState(defaultHomeImageSize);
  const [natural, setNatural] = useState({ width: 0, height: 0 });
  useEffect(() => { setSize(parseHomeImageSize(data.home_image_size)); }, [data.home_image_size]);
  const input = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient(); const { toast } = useToast();
  const slot = homeImageSlots[0];
  const save = useMutation({
    mutationFn: async ({ file, dimensions = false }: { file?: File; dimensions?: boolean }) => {
      let url = ''; let path: string | undefined;
      if (file) {
        const types: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
        if (!types[file.type]) throw new Error('JPG, PNG, WEBP, GIF ചിത്രങ്ങൾ മാത്രം തിരഞ്ഞെടുക്കുക.');
        if (file.size > 10 * 1024 * 1024) throw new Error('ചിത്രത്തിന്റെ വലുപ്പം 10 MB-യിൽ താഴെയായിരിക്കണം.');
        path = `home/${slot.key}/${crypto.randomUUID()}.${types[file.type]}`;
        const { error } = await supabase.storage.from('org-media').upload(path, file, { contentType: file.type });
        if (error) throw error;
        url = supabase.storage.from('org-media').getPublicUrl(path).data.publicUrl;
      }
      const row = dimensions ? { key: 'home_image_size', value: JSON.stringify(homeImageSizeSchema.parse(size)) } : { key: slot.key, value: url };
      const { error } = await supabase.from('organization_settings').upsert(row, { onConflict: 'key' });
      if (error) { if (path) await supabase.storage.from('org-media').remove([path]); throw error; }
    },
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: homeImagesQueryKey }); toast({ title: 'ഹോം ചിത്രം സേവ് ചെയ്തു', description: 'ദാതാക്കളുടെ ഹോം പേജിൽ മാറ്റം കാണിക്കും.' }); },
    onError: () => toast({ title: 'ചിത്രം സേവ് ചെയ്യാനായില്ല', description: 'മുൻപുണ്ടായിരുന്ന ക്രമീകരണം മാറ്റിയിട്ടില്ല. വീണ്ടും ശ്രമിക്കുക.', variant: 'destructive' }),
  });
  return <Card><CardHeader><CardTitle className="flex items-center gap-2"><Image className="h-5 w-5 text-primary" />ഹോം പേജിലെ ചിത്രം</CardTitle></CardHeader>
    <CardContent className="space-y-4">
      <p className="text-sm text-muted-foreground">മൂന്ന് ചിത്രങ്ങൾക്ക് പകരം ഒറ്റ ചിത്രം മാത്രം. ആവശ്യമായ ചിത്രം അപ്‌ലോഡ് ചെയ്യാം. JPG, PNG, WEBP, GIF; പരമാവധി 10 MB.</p>
      {isLoading ? <p role="status">ചിത്രം ലഭ്യമാക്കുന്നു...</p> : isError ? <div role="alert">ചിത്രം ലഭ്യമാക്കാനായില്ല. <Button onClick={() => refetch()}>വീണ്ടും ശ്രമിക്കുക</Button></div> :
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(260px,1fr)]">
        <div className="space-y-4">
          <input ref={input} aria-label="ഹോം ചിത്രം തിരഞ്ഞെടുക്കുക" type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; if (file) save.mutate({ file }); }} />
          <Button variant="outline" disabled={save.isPending} onClick={() => input.current?.click()}><Upload className="h-4 w-4 mr-2" />ഹോം ചിത്രം മാറ്റുക</Button>
          <div className="grid grid-cols-2 gap-4">{(['width', 'height'] as const).map(key => <div className="space-y-2" key={key}><Label htmlFor={`home-image-${key}`}>{key === 'width' ? 'ചിത്രത്തിന്റെ വീതി (px)' : 'ചിത്രത്തിന്റെ ഉയരം (px)'}</Label><Input id={`home-image-${key}`} type="number" min={80} max={1000} value={size[key]} onChange={e => setSize(prev => ({ ...prev, [key]: Math.max(80, Math.min(1000, Math.round(Number(e.target.value) || 80))) }))} /></div>)}</div>
          <p className="text-sm" data-testid="home-image-dimensions">പ്രദർശന അളവ്: {size.width} × {size.height} px</p>
          <p className="text-xs text-muted-foreground">ചെറിയ സ്ക്രീനിൽ വീതി ലഭ്യമായ ഇടത്തിനനുസരിച്ച് ചുരുങ്ങും. ചിത്രം മുറിക്കാതെ പൂർണ്ണമായി കാണിക്കും.</p>
          <Button disabled={save.isPending} onClick={() => save.mutate({ dimensions: true })}>ചിത്രത്തിന്റെ അളവ് സേവ് ചെയ്യുക</Button>
          <Button variant="ghost" disabled={save.isPending || !data[slot.key]} onClick={() => save.mutate({})}><RotateCcw className="h-3 w-3 mr-1" />പഴയ ചിത്രം തിരിച്ചെടുക്കുക</Button>
        </div>
        <div className="min-w-0 space-y-2 rounded-xl border p-3">
          <p className="text-sm font-semibold">ചിത്രത്തിന്റെ തത്സമയ മുൻകാഴ്ച</p>
          <div className="max-h-[420px] overflow-auto bg-muted rounded-lg flex justify-center"><img src={data[slot.key] || slot.fallback} alt="ഹോം ചിത്രം" data-testid="home-image-preview" style={{ width: size.width, maxWidth: '100%', height: size.height, objectFit: 'contain' }} onLoad={e => setNatural({ width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight })} onError={e => { if (e.currentTarget.getAttribute('src') !== slot.fallback) e.currentTarget.src = slot.fallback; }} /></div>
          <p className="text-xs text-muted-foreground">യഥാർത്ഥ ചിത്രത്തിന്റെ അളവ്: {natural.width} × {natural.height} px</p>
        </div>
      </div>}
    </CardContent></Card>;
}
