import { useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { ChildButton, defaultHomeButtons, HomeButton, homeButtonSchema, homePageOptions, moveHomeButton, newHomeButton } from '@/lib/homeButtons';
import { homeButtonsQueryKey, useHomeButtons } from '@/hooks/useHomeButtons';
import { EditorSelect } from './AppearanceManager';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { ArrowDown, ArrowUp, LayoutGrid, Plus, Trash2 } from 'lucide-react';

function ButtonFields({ value, change, disabled }: { value: ChildButton; change: (patch: Partial<ChildButton>) => void; disabled: boolean }) {
  const fileInput = useRef<HTMLInputElement>(null); const [uploading, setUploading] = useState(false); const { toast } = useToast();
  async function upload(file: File) {
    setUploading(true);
    try {
      const types: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
      if (!types[file.type] || file.size > 10 * 1024 * 1024) throw new Error('Invalid image');
      const path = `home-panels/${crypto.randomUUID()}.${types[file.type]}`;
      const { error } = await supabase.storage.from('org-media').upload(path, file, { contentType: file.type });
      if (error) throw error;
      change({ image: supabase.storage.from('org-media').getPublicUrl(path).data.publicUrl });
      toast({ title: 'ചിത്രം അപ്‌ലോഡ് ചെയ്തു', description: 'ബട്ടണുകൾ സേവ് ചെയ്താൽ ഈ ചിത്രം പേജിൽ കാണും.' });
    } catch { toast({ title: 'ചിത്രം അപ്‌ലോഡ് ചെയ്യാനായില്ല', description: '10 MB-യിൽ താഴെയുള്ള JPG, PNG, WEBP, GIF ചിത്രം തിരഞ്ഞെടുക്കുക.', variant: 'destructive' }); }
    finally { setUploading(false); }
  }
  const numbers = [['size', 'എഴുത്തിന്റെ വലുപ്പം', 12, 28], ['height', 'ബട്ടൺ ഉയരം', 40, 160], ['radius', 'മൂലകളുടെ വട്ടം', 0, 40]] as const;
  return <fieldset disabled={disabled || uploading} className="space-y-4">
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-2"><Label htmlFor={`${value.id}-label`}>ബട്ടൺ പേര് (മലയാളം)</Label><Input id={`${value.id}-label`} maxLength={150} value={value.label} onChange={e => change({ label: e.target.value })} /></div>
      <div className="space-y-2"><Label htmlFor={`${value.id}-english`}>ബട്ടൺ പേര് (ഇംഗ്ലീഷ്)</Label><Input id={`${value.id}-english`} maxLength={150} value={value.labelEn} onChange={e => change({ labelEn: e.target.value })} /></div>
      <EditorSelect label="തുറക്കേണ്ട ഉള്ളടക്കം" value={value.kind} options={[[ 'page', 'നിലവിലുള്ള പേജ്'], ['custom', 'പുതിയ ഉള്ളടക്കം']]} onChange={kind => change({ kind: kind as ChildButton['kind'], side: kind === 'custom' && value.side === 'none' ? 'right' : value.side })} />
      <EditorSelect label="തുറക്കുന്ന ദിശ" value={value.side} options={[...(value.kind === 'page' ? [[ 'none', 'നേരിട്ട് പേജ് തുറക്കുക'] as const] : []), ['left', 'ഇടതുവശത്തുനിന്ന്'], ['right', 'വലതുവശത്തുനിന്ന്'], ['top', 'മുകളിൽനിന്ന്'], ['bottom', 'താഴെനിന്ന്']]} onChange={side => change({ side: side as ChildButton['side'] })} />
      {value.kind === 'page' && <EditorSelect label="തുറക്കേണ്ട പേജ്" value={value.target} options={homePageOptions} onChange={target => change({ target })} />}
      <EditorSelect label="ബട്ടൺ വീതി" value={value.span} options={[[ '1', 'പകുതി വരി'], ['2', 'മുഴുവൻ വരി']]} onChange={span => change({ span: span as ChildButton['span'] })} />
      {numbers.map(([key, title, min, max]) => <div className="space-y-2" key={key}><Label htmlFor={`${value.id}-${key}`}>{title} (px)</Label><Input id={`${value.id}-${key}`} type="number" min={min} max={max} value={value[key]} onChange={e => { const n = Number(e.target.value); if (Number.isFinite(n)) change({ [key]: Math.max(min, Math.min(max, Math.round(n))) }); }} /></div>)}
      {([['background', 'ബട്ടൺ നിറം'], ['color', 'ബട്ടൺ എഴുത്തിന്റെ നിറം']] as const).map(([key, title]) => <div className="space-y-2" key={key}><Label htmlFor={`${value.id}-${key}`}>{title}</Label><Input className="w-20 p-1" id={`${value.id}-${key}`} type="color" value={value[key]} onChange={e => change({ [key]: e.target.value })} /></div>)}
    </div>
    {value.kind === 'custom' && <div className="space-y-3">
      <div className="space-y-2"><Label htmlFor={`${value.id}-content`}>പേജിലെ ഉള്ളടക്കം</Label><Textarea id={`${value.id}-content`} rows={4} maxLength={20000} value={value.content} onChange={e => change({ content: e.target.value })} /></div>
      {value.image && <img src={value.image} alt="പേജിലെ ചിത്രം" className="max-h-40 rounded-lg object-contain" />}
      <input ref={fileInput} aria-label={`${value.label} പേജിലേക്ക് ചിത്രം തിരഞ്ഞെടുക്കുക`} className="hidden" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; if (file) upload(file); }} />
      <div className="flex gap-2"><Button type="button" variant="outline" onClick={() => fileInput.current?.click()} disabled={uploading}>{uploading ? 'അപ്‌ലോഡ് ചെയ്യുന്നു...' : 'പേജിലേക്ക് ചിത്രം ചേർക്കുക'}</Button>{value.image && <Button type="button" variant="ghost" onClick={() => change({ image: '' })}>ചിത്രം ഒഴിവാക്കുക</Button>}</div>
    </div>}
    <div className="flex gap-2 items-center"><Switch id={`${value.id}-enabled`} checked={value.enabled} onCheckedChange={enabled => change({ enabled })} /><Label htmlFor={`${value.id}-enabled`}>ബട്ടൺ കാണിക്കുക</Label></div>
  </fieldset>;
}
export default function HomeButtonsManager() {
  const { data, isLoading, isError, refetch } = useHomeButtons(); const [buttons, setButtons] = useState<HomeButton[]>(defaultHomeButtons);
  const { toast } = useToast(); const queryClient = useQueryClient();
  useEffect(() => { if (data) setButtons(data); }, [data]);
  const change = (id: string, patch: Partial<HomeButton>) => setButtons(prev => prev.map(b => b.id === id ? { ...b, ...patch } : b));
  const save = useMutation({ mutationFn: async () => {
    const parsed = z.array(homeButtonSchema).max(100).safeParse(buttons);
    if (!parsed.success) throw new Error('validation');
    const { error } = await supabase.from('organization_settings').upsert({ key: 'home_buttons', value: JSON.stringify(parsed.data) }, { onConflict: 'key' });
    if (error) throw error;
  }, onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: homeButtonsQueryKey }); toast({ title: 'ഹോം ബട്ടണുകൾ സേവ് ചെയ്തു' }); },
  onError: () => toast({ title: 'ബട്ടണുകൾ സേവ് ചെയ്യാനായില്ല', description: 'ഓരോ ബട്ടണിനും പേര് നൽകിയെന്ന് ഉറപ്പാക്കി വീണ്ടും ശ്രമിക്കുക.', variant: 'destructive' }) });
  return <Card><CardHeader><CardTitle className="flex items-center gap-2"><LayoutGrid className="w-5 h-5 text-primary" />ഹോം ബട്ടണുകളും സ്ലൈഡ് പേജുകളും</CardTitle></CardHeader><CardContent className="space-y-4">
    <p className="text-sm text-muted-foreground">ബട്ടണുകൾ ചേർക്കാനും മറയ്ക്കാനും മുകളിലേക്കോ താഴേക്കോ മാറ്റാനും കഴിയും. ക്രമത്തിൽ ഇടതുനിന്ന് വലത്തേക്ക് കാണിക്കും. ഓരോന്നിനും നിറം, വലുപ്പം, തുറക്കുന്ന ദിശ, ഉള്ളടക്കം എന്നിവ തിരഞ്ഞെടുക്കാം. പുതിയ ഉള്ളടക്കത്തിന് ഉള്ളിലും കൂടുതൽ ബട്ടണുകൾ ചേർക്കാം.</p>
    {isLoading ? <p role="status">ബട്ടണുകൾ ലഭ്യമാക്കുന്നു...</p> : isError ? <div role="alert">ബട്ടണുകൾ ലഭ്യമാക്കാനായില്ല.<Button onClick={() => refetch()}>വീണ്ടും ശ്രമിക്കുക</Button></div> : <>
      {buttons.map((button, index) => <details key={button.id} className="rounded-xl border p-4" data-testid={`button-editor-${index}`}>
        <summary className="cursor-pointer font-semibold">{index + 1}. {button.label || 'പേരില്ലാത്ത ബട്ടൺ'}{!button.enabled && ' (മറച്ചിരിക്കുന്നു)'}</summary>
        <div className="pt-4 space-y-4">
          <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" aria-label={`${button.label} മുകളിലേക്ക് മാറ്റുക`} disabled={save.isPending || index === 0} onClick={() => setButtons(prev => moveHomeButton(prev, index, -1))}><ArrowUp className="h-4 w-4" /></Button><Button variant="outline" size="sm" aria-label={`${button.label} താഴേക്ക് മാറ്റുക`} disabled={save.isPending || index === buttons.length - 1} onClick={() => setButtons(prev => moveHomeButton(prev, index, 1))}><ArrowDown className="h-4 w-4" /></Button><Button variant="destructive" size="sm" disabled={save.isPending} onClick={() => setButtons(prev => prev.filter(b => b.id !== button.id))}><Trash2 className="h-4 w-4 mr-1" />ബട്ടൺ ഒഴിവാക്കുക</Button></div>
          <ButtonFields value={button} change={patch => change(button.id, patch)} disabled={save.isPending} />
          {button.kind === 'custom' && <div className="space-y-3 border-t pt-4">
            <h4 className="font-semibold">ഈ പേജിനുള്ളിലെ ബട്ടണുകൾ</h4>
            {button.children.map((child, childIndex) => <details className="rounded-lg border p-3" key={child.id}><summary className="cursor-pointer">{childIndex + 1}. {child.label}</summary><div className="pt-3 space-y-3"><ButtonFields value={child} disabled={save.isPending} change={patch => change(button.id, { children: button.children.map(c => c.id === child.id ? { ...c, ...patch } : c) })} /><Button variant="outline" size="sm" onClick={() => change(button.id, { children: button.children.filter(c => c.id !== child.id) })}>ഉള്ളിലെ ബട്ടൺ ഒഴിവാക്കുക</Button></div></details>)}
            <Button variant="outline" disabled={save.isPending || button.children.length >= 50} onClick={() => change(button.id, { children: [...button.children, newHomeButton(crypto.randomUUID())] })}><Plus className="w-4 h-4 mr-2" />ഉള്ളിൽ ബട്ടൺ ചേർക്കുക</Button>
          </div>}
        </div>
      </details>)}
      <div className="flex gap-3 flex-wrap"><Button variant="outline" disabled={save.isPending || buttons.length >= 100} onClick={() => setButtons(prev => [...prev, newHomeButton(crypto.randomUUID())])}><Plus className="h-4 w-4 mr-2" />ഹോം ബട്ടൺ ചേർക്കുക</Button><Button disabled={save.isPending} onClick={() => save.mutate()}>{save.isPending ? 'സേവ് ചെയ്യുന്നു...' : 'ഹോം ബട്ടണുകൾ സേവ് ചെയ്യുക'}</Button></div>
      <Button variant="ghost" disabled={save.isPending} onClick={() => setButtons(defaultHomeButtons())}>നിലവിലെ നാല് ബട്ടണുകൾ തിരിച്ചെടുക്കുക</Button>
      <p className="text-xs text-muted-foreground">മാറ്റങ്ങൾ സേവ് ചെയ്താൽ മാത്രമേ ഹോം പേജിൽ ബാധകമാകൂ.</p>
    </>}
  </CardContent></Card>;
}
