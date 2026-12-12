import { SmartImage } from "@/components/design/SmartImage";
import { Link } from "@/components/navigation/Link";
import { getThumbnailSrc } from "@/utils/thumbnailUrl";

import type { Photo } from "@indago/hyper-json";

interface PhotoGridProps {
  photos: Photo[];
  albumSlug: string;
  baseUrl: string;
}

export function PhotoGrid({ photos, albumSlug, baseUrl }: PhotoGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {photos.map((photo) => (
        <Link
          key={photo.id}
          to={`${baseUrl}${albumSlug}/${photo.id}`}
          className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-200 dark:bg-stone-950 block"
        >
          <SmartImage
            src={getThumbnailSrc(photo.src)}
            alt={photo.alt || photo.title || photo.id}
            fallbackTitle={photo.title || photo.alt}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          {photo.title && (
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-3 opacity-0 group-hover:opacity-100 transition-opacity">
              <p className="text-xs font-medium text-white truncate">{photo.title}</p>
            </div>
          )}
        </Link>
      ))}
    </div>
  );
}
