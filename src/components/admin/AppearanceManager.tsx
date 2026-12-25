import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { appearanceQueryKey, useAppearanceConfig } from '@/contexts/AppearanceContext';
import { AppearanceConfig, AppearanceStyle, defaultAppearance, emptyAppearance, Portal, portalPages } from '@/lib/appearance';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Palette } from 'lucide-react';
import MobilePagePreview from './MobilePagePreview';

export function EditorSelect({ label, value, options, onChange }: { label: string; value: string; options: readonly (readonly [string, string])[]; onChange: (value: string) => void }) {
  return <div className="space-y-2"><Label>{label}</Label><Select value={value} onValueChange={onChange}><SelectTrigger aria-label={label}><SelectValue /></SelectTrigger><SelectContent>{options.map(([key, title]) => <SelectItem key={key} value={key}>{title}</SelectItem>)}</SelectContent></Select></div>;
}
export default function AppearanceManager() {
  const { data, isLoading, isError, refetch } = useAppearanceConfig();
  const [draft, setDraft] = useState<AppearanceConfig>(emptyAppearance);
  const [portal, setPortal] = useState<Portal>('donor');
  const [page, setPage] = useState('all');
  const portalTitle = { donor: 'ദാതാക്കൾ', admin: 'അഡ്മിൻ', assistant: 'അസിസ്റ്റന്റ്' }[portal];
  const pageTitle = page === 'all' ? 'എല്ലാ പേജുകളും' : portalPages[portal].find(([path]) => path === page)?.[1];
  const queryClient = useQueryClient(); const { toast } = useToast();
  useEffect(() => { if (data) setDraft(data); }, [data]);
  const current = (page === 'all' ? draft[portal].style : draft[portal].pages[page]) || draft[portal].style || defaultAppearance;
  const update = (patch: Partial<AppearanceStyle>) => setDraft(prev => {
    const style = { ...current, ...patch };
    return { ...prev, [portal]: page === 'all' ? { ...prev[portal], style } : { ...prev[portal], pages: { ...prev[portal].pages, [page]: style } } };
  });
  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('organization_settings').upsert({ key: 'appearance_config', value: JSON.stringify(draft) }, { onConflict: 'key' });
      if (error) throw error;
    },
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: appearanceQueryKey }); toast({ title: 'രൂപക്രമീകരണങ്ങൾ സേവ് ചെയ്തു' }); },
    onError: () => toast({ title: 'സേവ് ചെയ്യാനായില്ല', description: 'മുൻപുള്ള ക്രമീകരണങ്ങൾ മാറ്റിയിട്ടില്ല. വീണ്ടും ശ്രമിക്കുക.', variant: 'destructive' }),
  });
  function reset() {
    setDraft(prev => {
      if (page === 'all') { const { style, ...rest } = prev[portal]; return { ...prev, [portal]: rest }; }
      const pages = { ...prev[portal].pages }; delete pages[page]; return { ...prev, [portal]: { ...prev[portal], pages } };
    });
  }
  const colors = [['primary', 'പ്രധാന നിറം'], ['background', 'പശ്ചാത്തല നിറം'], ['text', 'എഴുത്തിന്റെ നിറം'], ['card', 'കാർഡിന്റെ നിറം']] as const;
  const sizes = [['fontSize', 'എഴുത്തിന്റെ വലുപ്പം', 12, 24], ['buttonSize', 'ബട്ടൺ എഴുത്തിന്റെ വലുപ്പം', 12, 24], ['buttonHeight', 'ബട്ടൺ ഉയരം', 36, 72], ['radius', 'മൂലകളുടെ വട്ടം', 0, 32], ['contentWidth', 'പേജിന്റെ വീതി', 320, 1200]] as const;
  return <Card><CardHeader><CardTitle className="flex items-center gap-2"><Palette className="w-5 h-5 text-primary" />പേജുകളുടെ രൂപം</CardTitle></CardHeader><CardContent className="space-y-5">
    <p className="text-sm text-muted-foreground">ഓരോ പോർട്ടലിനും പൊതുവായ രൂപം നൽകാം; ഓരോ പേജിനും പ്രത്യേകം മാറ്റവും നൽകാം. പ്രവേശനനിയമങ്ങൾ മാറില്ല. മാറ്റങ്ങൾ സേവ് ചെയ്തശേഷമാണ് മറ്റുള്ളവർക്ക് കാണുക.</p>
    {isLoading ? <p role="status">ക്രമീകരണങ്ങൾ ലഭ്യമാക്കുന്നു...</p> : isError ? <div role="alert">ക്രമീകരണങ്ങൾ ലഭ്യമാക്കാനായില്ല.<Button onClick={() => refetch()}>വീണ്ടും ശ്രമിക്കുക</Button></div> : <>
      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_340px]" data-testid="appearance-editor-layout">
      <div className="min-w-0 space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <EditorSelect label="പോർട്ടൽ തിരഞ്ഞെടുക്കുക" value={portal} options={[[ 'donor', 'ദാതാക്കൾ'], ['admin', 'അഡ്മിൻ'], ['assistant', 'അസിസ്റ്റന്റ്']]} onChange={v => { setPortal(v as Portal); setPage('all'); }} />
        <EditorSelect label="പേജ് തിരഞ്ഞെടുക്കുക" value={page} options={[[ 'all', 'എല്ലാ പേജുകളും'], ...portalPages[portal]]} onChange={setPage} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{colors.map(([key, title]) => <div className="space-y-2" key={key}><Label htmlFor={`appearance-${key}`}>{title}</Label><div className="flex gap-2"><Input id={`appearance-${key}`} type="color" value={current[key]} onChange={e => update({ [key]: e.target.value })} className="w-16 p-1" /><span className="text-sm self-center">{current[key]}</span></div></div>)}</div>
      <div className="grid gap-4 sm:grid-cols-2">{sizes.map(([key, title, min, max]) => <div className="space-y-2" key={key}><Label htmlFor={`appearance-${key}`}>{title} (px)</Label><Input id={`appearance-${key}`} type="number" min={min} max={max} value={current[key]} onChange={e => { const value = Number(e.target.value); if (Number.isFinite(value)) update({ [key]: Math.max(min, Math.min(max, Math.round(value))) }); }} /></div>)}
        <EditorSelect label="പേജിന്റെ മോഡൽ" value={current.model} options={[[ 'original', 'നിലവിലെ മോഡൽ'], ['soft', 'മൃദുവായ നിഴൽ'], ['outlined', 'വ്യക്തമായ ബോർഡർ']]} onChange={v => update({ model: v as AppearanceStyle['model'] })} />
      </div>
      <p className="text-xs text-muted-foreground">വീതി ദാതാക്കളുടെ ഉള്ളടക്കത്തിന് ബാധകമാണ്; ചെറിയ സ്ക്രീനിൽ ലഭ്യമായ വീതി മാത്രം ഉപയോഗിക്കും. പ്രത്യേകം മാറ്റിയ പേജുകൾ പൊതുരൂപത്തെ മറികടക്കും.</p>
      <div className="flex flex-wrap gap-3"><Button disabled={save.isPending} onClick={() => save.mutate()}>{save.isPending ? 'സേവ് ചെയ്യുന്നു...' : 'രൂപം സേവ് ചെയ്യുക'}</Button><Button variant="outline" disabled={save.isPending} onClick={reset}>{page === 'all' ? 'നിലവിലെ രൂപം തിരിച്ചെടുക്കുക' : 'പൊതുരൂപം ഉപയോഗിക്കുക'}</Button></div>
      </div>
      <MobilePagePreview page={page === 'all' && portal !== 'donor' ? portal === 'admin' ? '/donors' : '/assistant' : page} title={`${portalTitle} · ${pageTitle}`} style={current} />
      </div>
    </>}
  </CardContent></Card>;
}
