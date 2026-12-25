import { useEffect, useRef, useState } from 'react';
import { AppearanceStyle, appearanceVariables } from '@/lib/appearance';
import { Eye } from 'lucide-react';
import { useHomeImages } from '@/hooks/useHomeImages';

export default function MobilePagePreview({ page, title, style }: { page: string; title: string; style: AppearanceStyle }) {
  const { data: homeImages } = useHomeImages();
  const frame = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(0);
  const src = page === 'all' || page === '/portal/home' ? '/settings/home-preview' : page === '/donor/:id' ? '/donors' : page;
  useEffect(() => {
    frame.current?.contentWindow?.postMessage({ type: 'appearance-preview', style }, window.location.origin);
  }, [style, loaded]);
  useEffect(() => {
    frame.current?.contentWindow?.postMessage({ type: 'refresh-home-preview' }, window.location.origin);
  }, [homeImages]);
  return <aside aria-label="പേജിന്റെ തത്സമയ മുൻകാഴ്ച" className="min-w-0 space-y-3 md:sticky md:top-24" data-testid="appearance-side-preview">
    <div><h3 className="flex items-center gap-2 font-semibold"><Eye className="h-4 w-4 text-primary" />മൊബൈൽ പേജ് മുൻകാഴ്ച</h3><p className="text-sm text-muted-foreground">{title}</p><p className="text-xs text-muted-foreground">നിറവും വലുപ്പവും ഉടൻ മാറും. സേവ് ചെയ്യുന്നതുവരെ മറ്റുള്ളവർക്ക് മാറ്റം കാണില്ല. പ്രവേശനം ആവശ്യമുള്ള പേജുകൾക്ക് അതത് പോർട്ടലിൽ പ്രവേശിക്കണം.</p></div>
    <div className="mx-auto w-full max-w-[360px] overflow-hidden rounded-[28px] border-[6px] border-foreground/80 bg-background shadow-lg">
      <div className="h-5 bg-foreground/80 flex justify-center"><span className="h-2 w-16 rounded-full bg-background/50" /></div>
      <iframe ref={frame} title="മൊബൈൽ പേജ് മുൻകാഴ്ച" src={src} onLoad={() => setLoaded(v => v + 1)} className="block h-[min(620px,65vh)] w-full border-0" data-testid="appearance-preview-page" style={appearanceVariables(style)} />
    </div>
  </aside>;
}
