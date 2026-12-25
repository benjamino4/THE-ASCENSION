import { useEffect, useState } from 'react';
import minionWarriorArtUrl from '../assets/images/minion_warrior_art_1798212692643.jpg';

const MAX_CACHE_ENTRIES = 48;
const CARD_WEBP_WIDTH = 384;
const CARD_WEBP_HEIGHT = 512;
const CARD_WEBP_QUALITY = 0.82;

const compressedWebpCache = new Map<string, string>();
const inFlightCompressions = new Map<string, Promise<string>>();

function touchCacheEntry(key: string, value: string): void {
  if (compressedWebpCache.has(key)) {
    compressedWebpCache.delete(key);
  }
  compressedWebpCache.set(key, value);
  while (compressedWebpCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = compressedWebpCache.keys().next().value;
    if (!oldestKey) break;
    const evictedUrl = compressedWebpCache.get(oldestKey);
    compressedWebpCache.delete(oldestKey);
    if (evictedUrl && evictedUrl.startsWith('blob:')) {
      URL.revokeObjectURL(evictedUrl);
    }
  }
}

export function resolveRasterCardArtUrl(card: {
  name?: string;
  artSourceName?: string;
  artMotifKey?: string;
  artUrl?: string;
}): string | undefined {
  if (card.artUrl && card.artUrl.trim().length > 0) {
    return card.artUrl.trim();
  }
  if (card.artMotifKey === 'minion-warrior') {
    return minionWarriorArtUrl;
  }
  const source = `${card.artSourceName ?? ''} ${card.name ?? ''}`.toLowerCase();
  if (source.includes('minion warrior')) {
    return minionWarriorArtUrl;
  }
  return undefined;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  img: HTMLImageElement,
  targetWidth: number,
  targetHeight: number,
): void {
  const srcW = img.naturalWidth || img.width || targetWidth;
  const srcH = img.naturalHeight || img.height || targetHeight;
  const scale = Math.max(targetWidth / srcW, targetHeight / srcH);
  const drawW = srcW * scale;
  const drawH = srcH * scale;
  const dx = (targetWidth - drawW) / 2;
  const dy = (targetHeight - drawH) / 2;
  ctx.clearRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

export async function compressImageToCardWebp(
  src: string,
  width = CARD_WEBP_WIDTH,
  height = CARD_WEBP_HEIGHT,
  quality = CARD_WEBP_QUALITY,
): Promise<string> {
  if (!src) return src;
  const cacheKey = `${src}|${width}x${height}@${quality}`;
  const cached = compressedWebpCache.get(cacheKey);
  if (cached) {
    touchCacheEntry(cacheKey, cached);
    return cached;
  }
  const existingFlight = inFlightCompressions.get(cacheKey);
  if (existingFlight) {
    return existingFlight;
  }

  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return src;
  }

  const job = new Promise<string>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = async () => {
      try {
        let outUrl = src;
        if (typeof OffscreenCanvas !== 'undefined') {
          const canvas = new OffscreenCanvas(width, height);
          const ctx = canvas.getContext('2d');
          if (ctx) {
            drawCoverImage(ctx, img, width, height);
            const blob = await canvas.convertToBlob({ type: 'image/webp', quality });
            if (blob && blob.size > 0) {
              outUrl = URL.createObjectURL(blob);
            }
          }
        } else if (typeof document !== 'undefined') {
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            drawCoverImage(ctx, img, width, height);
            const blob = await new Promise<Blob | null>((blobResolve) => {
              canvas.toBlob((result) => blobResolve(result), 'image/webp', quality);
            });
            if (blob && blob.size > 0) {
              outUrl = URL.createObjectURL(blob);
            }
          }
        }
        touchCacheEntry(cacheKey, outUrl);
        resolve(outUrl);
      } catch {
        resolve(src);
      } finally {
        inFlightCompressions.delete(cacheKey);
      }
    };
    img.onerror = () => {
      inFlightCompressions.delete(cacheKey);
      resolve(src);
    };
    img.src = src;
  });

  inFlightCompressions.set(cacheKey, job);
  return job;
}

export function useCardWebpArtwork(src?: string): string | undefined {
  const [resolvedSrc, setResolvedSrc] = useState<string | undefined>(() => {
    if (!src) return undefined;
    const cacheKey = `${src}|${CARD_WEBP_WIDTH}x${CARD_WEBP_HEIGHT}@${CARD_WEBP_QUALITY}`;
    return compressedWebpCache.get(cacheKey) ?? src;
  });

  useEffect(() => {
    let active = true;
    if (!src) {
      setResolvedSrc(undefined);
      return () => {
        active = false;
      };
    }

    const cacheKey = `${src}|${CARD_WEBP_WIDTH}x${CARD_WEBP_HEIGHT}@${CARD_WEBP_QUALITY}`;
    const cached = compressedWebpCache.get(cacheKey);
    if (cached) {
      setResolvedSrc(cached);
      return () => {
        active = false;
      };
    }

    setResolvedSrc(src);
    void compressImageToCardWebp(src).then((webpUrl) => {
      if (active && webpUrl) {
        setResolvedSrc(webpUrl);
      }
    });

    return () => {
      active = false;
    };
  }, [src]);

  return resolvedSrc;
}
