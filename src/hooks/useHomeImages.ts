import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import campusImage from '@/assets/campus-building.jpg';

export const homeImageSlots = [{ key: 'home_campus_url', label: 'ഹോം ചിത്രം', fallback: campusImage }] as const;
export type HomeImageKey = typeof homeImageSlots[number]['key'];
export const homeImagesQueryKey = ['home-images'];
export function useHomeImages() {
  return useQuery({
    queryKey: homeImagesQueryKey,
    queryFn: async () => {
      const { data, error } = await supabase.from('organization_settings').select('key, value').in('key', [...homeImageSlots.map(s => s.key), 'home_image_size']);
      if (error) throw error;
      return Object.fromEntries((data || []).map(row => [row.key, row.value || ''])) as Partial<Record<HomeImageKey | 'home_image_size', string>>;
    },
    staleTime: 30_000,
  });
}
