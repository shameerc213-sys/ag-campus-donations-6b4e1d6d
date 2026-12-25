import { CSSProperties, ReactNode, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { AppearanceStyle, appearanceStyleSchema, appearanceVariables, parseAppearance, resolveAppearance } from '@/lib/appearance';

export const appearanceQueryKey = ['appearance-config'];
export function useAppearanceConfig() {
  return useQuery({
    queryKey: appearanceQueryKey,
    queryFn: async () => {
      const { data, error } = await supabase.from('organization_settings').select('value').eq('key', 'appearance_config').maybeSingle();
      if (error) throw error;
      return parseAppearance(data?.value);
    },
    staleTime: 30_000,
  });
}
export function AppearanceScope({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { data } = useAppearanceConfig();
  const queryClient = useQueryClient();
  const [previewStyle, setPreviewStyle] = useState<AppearanceStyle>();
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (window.parent === window || event.source !== window.parent || event.origin !== window.location.origin) return;
      if (event.data?.type === 'refresh-home-preview') { void queryClient.invalidateQueries({ queryKey: ['home-images'] }); return; }
      if (event.data?.type !== 'appearance-preview') return;
      const parsed = appearanceStyleSchema.safeParse(event.data.style);
      if (parsed.success) setPreviewStyle(parsed.data);
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [queryClient]);
  const style = previewStyle || (data && resolveAppearance(data, pathname));
  useEffect(() => {
    if (!style) return;
    const root = document.documentElement;
    const variables = appearanceVariables(style);
    const previous = Object.fromEntries(Object.keys(variables).map(key => [key, root.style.getPropertyValue(key)]));
    Object.entries(variables).forEach(([key, value]) => root.style.setProperty(key, value));
    return () => Object.keys(variables).forEach(key => previous[key] ? root.style.setProperty(key, previous[key]) : root.style.removeProperty(key));
  }, [style]);
  return <div className={style ? 'appearance-scope' : undefined} data-model={style?.model}
    style={style ? appearanceVariables(style) as CSSProperties : undefined}>{children}</div>;
}
