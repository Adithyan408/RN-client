import { FALLBACK_BANNER_IMAGE, resolveImageUrl } from '../../utils/formatters';

interface PromotionalBannerProps {
  imageSrc?: string | null;
  alt?: string;
}

export function PromotionalBanner({
  imageSrc,
  alt = 'Promotional Banner',
}: PromotionalBannerProps) {
  return (
    <div className="my-6 sm:my-10 rounded-2xl overflow-hidden shadow-md">
      <img
        src={resolveImageUrl(imageSrc, FALLBACK_BANNER_IMAGE)}
        alt={alt}
        loading="lazy"
        decoding="async"
        className="w-full h-40 sm:h-64 lg:h-80 object-cover"
      />
    </div>
  );
}
