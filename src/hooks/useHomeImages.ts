import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import campusImage from '@/assets/campus-building.jpg';
import leader1Image from '@/assets/leader-1.jpg';
import leader2Image from '@/assets/leader-2.jpg';

export const homeImageSlots = [
  { key: 'home_leader_left_url', label: 'ഇടതുവശത്തെ നേതാവിന്റെ ചിത്രം', fallback: leader2Image },
  { key: 'home_leader_right_url', label: 'വലതുവശത്തെ നേതാവിന്റെ ചിത്രം', fallback: leader1Image },
  { key: 'home_campus_url', label: 'ക്യാമ്പസ് ചിത്രം', fallback: campusImage },
] as const;
export type HomeImageKey = typeof homeImageSlots[number]['key'];
export const homeImagesQueryKey = ['home-images'];
export function useHomeImages() {
  return useQuery({
    queryKey: homeImagesQueryKey,
    queryFn: async () => {
      const { data, error } = await supabase.from('organization_settings').select('key, value').in('key', homeImageSlots.map(s => s.key));
      if (error) throw error;
      return Object.fromEntries((data || []).map(row => [row.key, row.value || ''])) as Partial<Record<HomeImageKey, string>>;
    },
    staleTime: 30_000,
  });
}
