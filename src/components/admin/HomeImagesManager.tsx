import { useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { homeImageSlots, HomeImageKey, homeImagesQueryKey, useHomeImages } from '@/hooks/useHomeImages';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Image, RotateCcw, Upload } from 'lucide-react';

export default function HomeImagesManager() {
  const { data = {}, isLoading, isError, refetch } = useHomeImages();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const inputs = useRef<Partial<Record<HomeImageKey, HTMLInputElement | null>>>({});
  const [busyKey, setBusyKey] = useState<HomeImageKey | null>(null);
  const save = useMutation({
    mutationFn: async ({ key, file }: { key: HomeImageKey; file?: File }) => {
      let url = ''; let path: string | undefined;
      if (file) {
        const types: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
        if (!types[file.type]) throw new Error('JPG, PNG, WEBP, GIF ചിത്രങ്ങൾ മാത്രം തിരഞ്ഞെടുക്കുക.');
        if (file.size > 10 * 1024 * 1024) throw new Error('ചിത്രത്തിന്റെ വലുപ്പം 10 MB-യിൽ താഴെയായിരിക്കണം.');
        path = `home/${key}/${crypto.randomUUID()}.${types[file.type]}`;
        const { error } = await supabase.storage.from('org-media').upload(path, file, { contentType: file.type });
        if (error) throw error;
        url = supabase.storage.from('org-media').getPublicUrl(path).data.publicUrl;
      }
      const { error } = await supabase.from('organization_settings').upsert({ key, value: url }, { onConflict: 'key' });
      if (error) {
        if (path) await supabase.storage.from('org-media').remove([path]);
        throw error;
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: homeImagesQueryKey });
      toast({ title: 'ഹോം ചിത്രം സേവ് ചെയ്തു', description: 'ദാതാക്കളുടെ ഹോം പേജിൽ ഈ ചിത്രം കാണിക്കും.' });
    },
    onError: () => toast({ title: 'ചിത്രം സേവ് ചെയ്യാനായില്ല', description: 'മുൻപുണ്ടായിരുന്ന ചിത്രം മാറ്റിയിട്ടില്ല. വീണ്ടും ശ്രമിക്കുക.', variant: 'destructive' }),
    onSettled: () => setBusyKey(null),
  });
  return <Card>
    <CardHeader><CardTitle className="flex items-center gap-2"><Image className="h-5 w-5 text-primary" />ഹോം പേജിലെ ചിത്രങ്ങൾ</CardTitle></CardHeader>
    <CardContent className="space-y-4">
      <p className="text-sm text-muted-foreground">നേതാക്കളുടെ രണ്ട് ചിത്രങ്ങളും ക്യാമ്പസ് ചിത്രവും ഇവിടെ മാറ്റാം. JPG, PNG, WEBP, GIF; പരമാവധി 10 MB. ഈ ചിത്രങ്ങൾ ദാതാക്കളുടെ ഹോം പേജിൽ കാണും.</p>
      {isLoading ? <p role="status">ചിത്രങ്ങൾ ലഭ്യമാക്കുന്നു...</p> : isError ? <div role="alert">ചിത്രങ്ങൾ ലഭ്യമാക്കാനായില്ല. <Button onClick={() => refetch()}>വീണ്ടും ശ്രമിക്കുക</Button></div> :
        <div className="grid gap-4 sm:grid-cols-3">{homeImageSlots.map(slot => <div key={slot.key} className="space-y-3 rounded-xl border p-3">
          <h3 className="text-sm font-semibold">{slot.label}</h3>
          <img src={data[slot.key] || slot.fallback} alt={slot.label} className={`w-full rounded-lg ${slot.key === 'home_campus_url' ? 'aspect-video object-cover' : 'h-40 object-contain bg-muted'}`}
            onError={e => { if (e.currentTarget.getAttribute('src') !== slot.fallback) e.currentTarget.src = slot.fallback; }} />
          <input ref={el => { inputs.current[slot.key] = el; }} aria-label={`${slot.label} തിരഞ്ഞെടുക്കുക`} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden"
            onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; if (file) { setBusyKey(slot.key); save.mutate({ key: slot.key, file }); } }} />
          <Button className="w-full" variant="outline" disabled={save.isPending} onClick={() => inputs.current[slot.key]?.click()}>
            <Upload className="h-4 w-4 mr-2" />{busyKey === slot.key ? 'സേവ് ചെയ്യുന്നു...' : `${slot.key === 'home_campus_url' ? 'ക്യാമ്പസ്' : slot.key === 'home_leader_left_url' ? 'ഇടത് നേതാവ്' : 'വലത് നേതാവ്'} ചിത്രം മാറ്റുക`}
          </Button>
          <Button className="w-full text-xs" variant="ghost" disabled={save.isPending || !data[slot.key]} onClick={() => { setBusyKey(slot.key); save.mutate({ key: slot.key }); }}>
            <RotateCcw className="h-3 w-3 mr-1" />{slot.key === 'home_campus_url' ? 'ക്യാമ്പസ്' : slot.key === 'home_leader_left_url' ? 'ഇടത് നേതാവ്' : 'വലത് നേതാവ്'} പഴയ ചിത്രം തിരിച്ചെടുക്കുക
          </Button>
        </div>)}</div>}
    </CardContent>
  </Card>;
}
