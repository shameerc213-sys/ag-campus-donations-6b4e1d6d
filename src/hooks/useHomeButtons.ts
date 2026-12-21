import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { parseHomeButtons } from '@/lib/homeButtons';
export const homeButtonsQueryKey = ['home-buttons'];
export function useHomeButtons() {
  return useQuery({ queryKey: homeButtonsQueryKey, queryFn: async () => {
    const { data, error } = await supabase.from('organization_settings').select('value').eq('key', 'home_buttons').maybeSingle();
    if (error) throw error;
    return parseHomeButtons(data?.value);
  }, staleTime: 30_000 });
}
