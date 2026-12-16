'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import {
  getWallpaperThumbnailUrl,
  isGifMediaUrl,
  isVideoMediaUrl,
} from '../../utils/mediaValidation';

interface WallpaperThumbnailProps {
  url: string;
  name: string;
  mediaType?: 'image' | 'video';
  heightClass?: string;
}

/**
 * High-performance wallpaper thumbnail renderer:
 * - Defers loading offscreen media with IntersectionObserver.
 * - Uses resized static thumbnails/posters at rest (zero simultaneous video decoders).
 * - Only plays video / animated GIF on hover for the single hovered card.
 */
export const WallpaperThumbnail: React.FC<WallpaperThumbnailProps> = React.memo(
  ({ url, name, mediaType, heightClass = 'h-24' }) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const [inView, setInView] = useState(false);
    const [isHovered, setIsHovered] = useState(false);
    const [isLoaded, setIsLoaded] = useState(false);

    const isVideo = isVideoMediaUrl(url, mediaType);
    const isGif = !isVideo && isGifMediaUrl(url);
    const thumbUrl = getWallpaperThumbnailUrl(url, { isVideo, isGif, width: 480 });

    useEffect(() => {
      const el = containerRef.current;
      if (!el || typeof IntersectionObserver === 'undefined') {
        setInView(true);
        return;
      }

      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            setInView(true);
            observer.disconnect();
          }
        },
        { rootMargin: '200px' }
      );

      observer.observe(el);
      return () => observer.disconnect();
    }, []);

    // Control non-poster local <video> playback strictly on hover
    useEffect(() => {
      const vid = videoRef.current;
      if (!vid) return;
      if (isHovered) {
        vid.play().catch(() => undefined);
      } else {
        vid.pause();
        if (vid.currentTime > 0) {
          vid.currentTime = 0;
        }
      }
    }, [isHovered]);

    return (
      <div
        ref={containerRef}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`relative w-full overflow-hidden bg-slate-900 ${heightClass}`}
      >
        {!isLoaded && inView && (
          <div
            aria-hidden="true"
            className="absolute inset-0 animate-pulse bg-slate-800/70"
          />
        )}

        {inView &&
          (isVideo ? (
            thumbUrl ? (
              isHovered ? (
                <video
                  src={url}
                  poster={thumbUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="metadata"
                  onLoadedData={() => setIsLoaded(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <img
                  src={thumbUrl}
                  alt={name}
                  loading="lazy"
                  decoding="async"
                  onLoad={() => setIsLoaded(true)}
                  className="h-full w-full object-cover"
                />
              )
            ) : (
              <video
                ref={videoRef}
                src={url}
                loop
                muted
                playsInline
                preload="metadata"
                onLoadedMetadata={() => setIsLoaded(true)}
                className="h-full w-full object-cover"
              />
            )
          ) : (
            <img
              src={isGif && isHovered ? url : thumbUrl || url}
              alt={name}
              loading="lazy"
              decoding="async"
              onLoad={() => setIsLoaded(true)}
              className="h-full w-full object-cover"
            />
          ))}

        {isVideo && !isHovered && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur-xs"
          >
            <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
          </span>
        )}
      </div>
    );
  }
);

WallpaperThumbnail.displayName = 'WallpaperThumbnail';
