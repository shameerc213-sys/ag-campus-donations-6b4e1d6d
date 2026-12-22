import { CSSProperties, lazy, Suspense, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAppearanceConfig } from '@/contexts/AppearanceContext';
import { appearanceVariables, resolveAppearance } from '@/lib/appearance';
import { ChildButton, defaultHomeButtons, HomeButton } from '@/lib/homeButtons';
import { useHomeButtons } from '@/hooks/useHomeButtons';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';

const pages = {
  '/portal/initiatives': lazy(() => import('@/pages/donor-portal/DonorInitiatives')),
  '/portal/gatherings': lazy(() => import('@/pages/donor-portal/DonorGatherings')),
  '/portal/contacts': lazy(() => import('@/pages/donor-portal/DonorContacts')),
  '/portal/dua-request': lazy(() => import('@/pages/donor-portal/DonorDuaRequest')),
  '/portal/about': lazy(() => import('@/pages/donor-portal/DonorAbout')),
  '/portal/gallery': lazy(() => import('@/pages/donor-portal/DonorGallery')),
  '/portal/donations': lazy(() => import('@/pages/donor-portal/DonorDonations')),
};
export default function ConfigurableHomeButtons() {
  const { data = defaultHomeButtons(), isError } = useHomeButtons(); const { data: appearance } = useAppearanceConfig();
  const { language } = useLanguage(); const navigate = useNavigate(); const [stack, setStack] = useState<(HomeButton | ChildButton)[]>([]);
  const active = stack[stack.length - 1]; const title = (b: ChildButton) => language === 'en' ? b.labelEn || b.label : b.label;
  const style = appearance && resolveAppearance(appearance, active?.kind === 'page' ? active.target : '/portal/home');
  const Page = active?.kind === 'page' ? pages[active.target as keyof typeof pages] : null;
  function open(button: HomeButton | ChildButton) {
    if (button.kind === 'page' && button.side === 'none') { setStack([]); navigate(button.target); }
    else setStack(prev => [...prev, button]);
  }
  function grid(buttons: (HomeButton | ChildButton)[]) {
    return <div className="grid grid-cols-2 gap-3">{buttons.filter(b => b.enabled).map(button => <button type="button" key={button.id} onClick={() => open(button)}
      className="w-full px-3 py-3 border-2 border-primary/40 whitespace-pre-line leading-tight text-center break-words"
      style={{ gridColumn: `span ${button.span}`, backgroundColor: button.background, color: button.color, fontSize: button.size, minHeight: button.height, borderRadius: button.radius }}>{title(button)}</button>)}</div>;
  }
  return <>
    {isError && <p role="status" className="text-xs text-muted-foreground">{language === 'ml' ? 'ബട്ടൺ മാറ്റങ്ങൾ ലഭ്യമാക്കാനായില്ല; നിലവിലെ ബട്ടണുകൾ കാണിക്കുന്നു.' : 'Could not load button updates; showing default buttons.'}</p>}
    {grid(data)}
    <Sheet open={!!active} onOpenChange={open => { if (!open) setStack([]); }}>
      <SheetContent side={active?.side === 'none' ? 'right' : active?.side || 'right'} data-testid="home-slide-panel"
        className={`${style ? 'appearance-scope' : ''} home-slide-panel overflow-y-auto w-full sm:max-w-xl max-h-[100dvh]`}
        data-model={style?.model} style={{ ...(style ? appearanceVariables(style) : {}), minHeight: 0 } as CSSProperties}>
        <SheetHeader><SheetTitle>{active ? title(active) : ''}</SheetTitle><SheetDescription className="sr-only">{language === 'ml' ? 'തിരഞ്ഞെടുത്ത ബട്ടണിന്റെ ഉള്ളടക്കം' : 'Selected button content'}</SheetDescription></SheetHeader>
        {stack.length > 1 && <Button variant="outline" className="mt-3" onClick={() => setStack(prev => prev.slice(0, -1))}>{language === 'ml' ? 'തിരികെ' : 'Back'}</Button>}
        <div className="mt-5 space-y-4">
          {Page ? <Suspense fallback={<p role="status">{language === 'ml' ? 'പേജ് തുറക്കുന്നു...' : 'Loading page...'}</p>}><Page /></Suspense> : active && <>
            {active.image && <img src={active.image} alt={title(active)} className="w-full max-h-96 rounded-xl object-contain" />}
            {active.content && <p className="whitespace-pre-wrap break-words">{active.content}</p>}
            {'children' in active && grid(active.children)}
          </>}
        </div>
      </SheetContent>
    </Sheet>
  </>;
}
