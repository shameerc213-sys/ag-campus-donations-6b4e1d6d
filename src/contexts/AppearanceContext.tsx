import { CSSProperties, ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { appearanceVariables, parseAppearance, resolveAppearance } from '@/lib/appearance';
import '@/appearance.css';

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
  return <div className={style ? 'appearance-scope' : undefined} data-model={style?.model}
    style={style ? appearanceVariables(style) as CSSProperties : undefined}>{children}</div>;
}
