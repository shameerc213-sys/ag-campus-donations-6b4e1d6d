import { CSSProperties, ReactNode, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { appearanceVariables, parseAppearance, resolveAppearance } from '@/lib/appearance';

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
  const style = data && resolveAppearance(data, pathname);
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
