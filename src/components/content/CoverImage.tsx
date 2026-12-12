import { ZoomableImage } from "@/components/mdx/ZoomableImage";

type CoverImageProps = {
  src: string;
  alt: string;
  maxHeightClass?: string;
  fill?: boolean;
};

export function CoverImage({ src, alt, maxHeightClass, fill }: CoverImageProps) {
  return (
    <ZoomableImage
      src={src}
      alt={alt}
      fill={fill}
      loading="eager"
      className={fill ? maxHeightClass : `rounded-2xl ${maxHeightClass ?? "max-h-[420px]"}`}
    />
  );
}
