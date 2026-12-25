import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDonorAuth } from '@/contexts/DonorAuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import PortalHeader from '@/components/portal/PortalHeader';
import PortalNav from '@/components/portal/PortalNav';
import campusImage from '@/assets/campus-building.jpg';
import { parseHomeImageSize } from '@/lib/homeImage';
import { useHomeImages } from '@/hooks/useHomeImages';
import ConfigurableHomeButtons from '@/components/portal/ConfigurableHomeButtons';

interface MediaItem {
  id: string;
  type: string;
  url: string;
  title: string | null;
}

const DonorHome = ({ preview = false }: { preview?: boolean }) => {
  const { donor, loading } = useDonorAuth();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const { data: homeImages = {} } = useHomeImages();

  useEffect(() => {
    if (!preview && !loading && !donor) {
      navigate('/portal');
    }
  }, [donor, loading, navigate, preview]);

  useEffect(() => {
    fetchMedia();
  }, []);

  const fetchMedia = async () => {
    try {
      const { data } = await supabase
        .from('org_media')
        .select('id, type, url, title')
        .order('created_at', { ascending: false })
        .limit(10);
      setMedia(data || []);
    } catch (error) {
      console.error('Error fetching media:', error);
    }
  };

  useEffect(() => {
    if (media.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % media.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [media.length]);

  const getYouTubeId = (url: string) => {
    const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=|shorts\/)|youtu\.be\/)([^"&?\/\s]{11})/;
    const match = url.match(regex);
    return match ? match[1] : null;
  };

  const getVideoThumbnail = (url: string) => {
    const ytId = getYouTubeId(url);
    if (ytId) return `https://img.youtube.com/vi/${ytId}/maxresdefault.jpg`;
    return null;
  };

  const handleMediaClick = (item: MediaItem) => {
    if (item.url) {
      window.open(item.url, '_blank');
    }
  };

  if (loading && !preview) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!donor && !preview) return null;
  const imageSize = parseHomeImageSize(homeImages.home_image_size);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PortalHeader />

      <div className="flex-1 flex flex-col max-w-lg mx-auto w-full">
        <div className="p-4 space-y-4">
          {/* Media Slider */}
          {media.length > 0 && (
            <div className="relative overflow-hidden rounded-2xl bg-muted aspect-video">
              {media.map((item, index) => {
                const isVideo = item.type === 'video';
                const thumbnail = isVideo ? getVideoThumbnail(item.url) : null;
                return (
                  <div
                    key={item.id}
                    className="absolute inset-0 transition-opacity duration-700 cursor-pointer"
                    style={{ opacity: index === currentSlide ? 1 : 0, pointerEvents: index === currentSlide ? 'auto' : 'none' }}
                    onClick={() => handleMediaClick(item)}
                  >
                    {isVideo && thumbnail ? (
                      <div className="relative w-full h-full">
                        <img
                          src={thumbnail}
                          alt={item.title || 'Video'}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            const ytId = getYouTubeId(item.url);
                            if (ytId) (e.target as HTMLImageElement).src = `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
                          }}
                        />
                        {/* Play button overlay */}
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-14 h-14 bg-red-600 rounded-full flex items-center justify-center shadow-lg">
                            <svg className="w-7 h-7 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M8 5v14l11-7z" />
                            </svg>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <img
                        src={item.url}
                        alt={item.title || 'Media'}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                );
              })}

              {media.length > 1 && (
                <>
                  <button
                    onClick={(e) => { e.stopPropagation(); setCurrentSlide(prev => (prev - 1 + media.length) % media.length); }}
                    className="absolute left-2 top-1/2 -translate-y-1/2 p-1 bg-black/30 rounded-full text-white z-10"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); setCurrentSlide(prev => (prev + 1) % media.length); }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 bg-black/30 rounded-full text-white z-10"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>

                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
                    {media.map((_, i) => (
                      <button
                        key={i}
                        onClick={(e) => { e.stopPropagation(); setCurrentSlide(i); }}
                        className={`w-2 h-2 rounded-full transition-colors ${
                          i === currentSlide ? 'bg-white' : 'bg-white/40'
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Action Buttons - 2x2 Grid */}
          <ConfigurableHomeButtons />

        </div>

        <div className="px-4 flex justify-center">
          <img src={homeImages.home_campus_url || campusImage}
            alt={language === 'ml' ? 'ഹോം ചിത്രം' : 'Home image'}
            style={{ width: imageSize.width, maxWidth: '100%', height: imageSize.height, objectFit: 'contain' }}
            className="block rounded-xl" loading="lazy"
            onError={e => { if (e.currentTarget.getAttribute('src') !== campusImage) e.currentTarget.src = campusImage; }} />
        </div>

        {/* Spacer for bottom nav */}
        <div className="h-20" />
      </div>

      <PortalNav />
    </div>
  );
};

export default DonorHome;
