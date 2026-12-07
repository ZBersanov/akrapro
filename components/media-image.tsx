import type { ImgHTMLAttributes } from "react";

export type MediaImageAsset = {
  src: string;
  srcSet?: string;
  webpSrcSet?: string;
  sizes?: string;
  width?: number;
  height?: number;
  alt?: string;
};

type MediaImageProps = Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  "src" | "srcSet" | "sizes" | "width" | "height" | "alt"
> & {
  image: MediaImageAsset;
  alt?: string;
  sizes?: string;
  priority?: boolean;
};

/**
 * Renders a responsive image with an optional WebP source.
 *
 * WordPress generates several image sizes and a WebP variant for each one, so
 * the browser can pick the smallest suitable file. `picture` uses
 * `display: contents` to keep the existing absolute/cover layouts untouched.
 */
export function MediaImage({
  image,
  alt,
  sizes,
  priority = false,
  loading,
  decoding = "async",
  className,
  ...rest
}: MediaImageProps) {
  if (!image.src) return null;

  const resolvedSizes = sizes ?? image.sizes;

  return (
    <picture className="contents">
      {image.webpSrcSet ? (
        <source type="image/webp" srcSet={image.webpSrcSet} sizes={resolvedSizes} />
      ) : null}
      <img
        src={image.src}
        srcSet={image.srcSet || undefined}
        sizes={resolvedSizes}
        width={image.width || undefined}
        height={image.height || undefined}
        alt={alt ?? image.alt ?? ""}
        loading={loading ?? (priority ? "eager" : "lazy")}
        fetchPriority={priority ? "high" : undefined}
        decoding={decoding}
        className={className}
        {...rest}
      />
    </picture>
  );
}
