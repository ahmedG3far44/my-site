export const MB = 1024 * 1024;
export const GLOBAL_MAX_UPLOAD_MB = 15;

export interface MediaFormatRule {
  type: 'Video' | 'Animated image' | 'Image';
  format: string;
  extensions: string[];
  mimeTypes: string[];
  maxMb: number;
  maxBytes: number;
  resourceType: 'video' | 'image';
}

export const MEDIA_FORMAT_RULES: MediaFormatRule[] = [
  {
    type: 'Video',
    format: 'MP4',
    extensions: ['.mp4'],
    mimeTypes: ['video/mp4'],
    maxMb: 15,
    maxBytes: 15 * MB,
    resourceType: 'video',
  },
  {
    type: 'Video',
    format: 'WebM',
    extensions: ['.webm'],
    mimeTypes: ['video/webm'],
    maxMb: 15,
    maxBytes: 15 * MB,
    resourceType: 'video',
  },
  {
    type: 'Animated image',
    format: 'GIF',
    extensions: ['.gif'],
    mimeTypes: ['image/gif'],
    maxMb: 5,
    maxBytes: 5 * MB,
    resourceType: 'image',
  },
  {
    type: 'Image',
    format: 'PNG',
    extensions: ['.png'],
    mimeTypes: ['image/png'],
    maxMb: 5,
    maxBytes: 5 * MB,
    resourceType: 'image',
  },
  {
    type: 'Image',
    format: 'JPEG',
    extensions: ['.jpg', '.jpeg'],
    mimeTypes: ['image/jpeg'],
    maxMb: 3,
    maxBytes: 3 * MB,
    resourceType: 'image',
  },
  {
    type: 'Image',
    format: 'WebP',
    extensions: ['.webp'],
    mimeTypes: ['image/webp'],
    maxMb: 3,
    maxBytes: 3 * MB,
    resourceType: 'image',
  },
];

export const ACCEPT_IMAGE_FILES = '.png,.jpg,.jpeg,.webp,.gif,image/png,image/jpeg,image/webp,image/gif';
export const ACCEPT_VIDEO_FILES = '.mp4,.webm,video/mp4,video/webm';
export const ACCEPT_ALL_MEDIA_FILES = `${ACCEPT_VIDEO_FILES},${ACCEPT_IMAGE_FILES}`;

export function getFileExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  return idx >= 0 ? filename.slice(idx).toLowerCase() : '';
}

export function isVideoMediaUrl(url: string, mediaType?: 'image' | 'video'): boolean {
  if (mediaType === 'video') return true;
  if (!url) return false;
  return /\.(mp4|webm)(\?.*)?$/i.test(url) || url.includes('/video/upload/');
}

export function isGifMediaUrl(url: string): boolean {
  if (!url) return false;
  return /\.gif(\?.*)?$/i.test(url);
}

/**
 * Returns a lightweight static thumbnail URL for wallpaper grids:
 * - Cloudinary images -> 480px auto-format/quality crop (first frame JPG for GIFs at rest)
 * - Cloudinary videos -> 480px first-frame JPEG poster (eliminates video decoding at rest)
 * - Unsplash images -> 480px thumbnail instead of 2400px full-res
 * Returns null for non-Cloudinary videos (caller falls back to metadata-only <video>).
 */
export function getWallpaperThumbnailUrl(
  url: string,
  options: { isVideo?: boolean; isGif?: boolean; width?: number } = {}
): string | null {
  if (!url) return null;
  const { isVideo = false, isGif = false, width = 480 } = options;

  // Cloudinary Video -> static JPG poster frame at t=0
  if (isVideo) {
    if (url.includes('res.cloudinary.com') && url.includes('/video/upload/')) {
      const transformed = url.replace(
        '/video/upload/',
        `/video/upload/so_0,f_jpg,q_auto,w_${width},c_fill/`
      );
      return transformed.replace(/\.(mp4|webm)(\?.*)?$/i, '.jpg$2');
    }
    return null;
  }

  // Cloudinary Image / GIF -> resized lightweight thumbnail (static frame 1 for GIFs at rest)
  if (url.includes('res.cloudinary.com') && url.includes('/image/upload/')) {
    const transform = isGif
      ? `f_jpg,pg_1,q_auto,w_${width},c_fill`
      : `f_auto,q_auto,w_${width},c_fill`;
    return url.replace('/image/upload/', `/image/upload/${transform}/`);
  }

  // Unsplash preset URLs -> request 480px instead of 2400px for grid thumbnails
  if (url.includes('images.unsplash.com')) {
    if (/[?&]w=\d+/.test(url)) {
      return url.replace(/([?&])w=\d+/, `$1w=${width}`).replace(/([?&])q=\d+/, '$1q=70');
    }
    const sep = url.includes('?') ? '&' : '?';
    return `${url}${sep}auto=format&fit=crop&w=${width}&q=70`;
  }

  return url;
}

/**
 * Validates a File against the exact supported formats and per-format max size rules.
 * Returns null if valid, or a descriptive user-facing error message if invalid.
 */
export function validateMediaFile(
  file: File,
  scope: 'image' | 'video' | 'both' = 'both'
): string | null {
  const ext = getFileExtension(file.name);
  const mime = (file.type || '').toLowerCase();

  const allowedRules = MEDIA_FORMAT_RULES.filter((rule) => {
    if (scope === 'image') return rule.resourceType === 'image';
    if (scope === 'video') return rule.resourceType === 'video';
    return true;
  });

  const matchedRule = allowedRules.find(
    (rule) =>
      (mime && rule.mimeTypes.includes(mime)) || (ext && rule.extensions.includes(ext))
  );

  if (!matchedRule) {
    const supportedList = allowedRules
      .map((r) => `${r.format} (${r.extensions.join('/')}, max ${r.maxMb} MB)`)
      .join(', ');
    return `Unsupported file format "${ext || mime || file.name}". Supported: ${supportedList}.`;
  }

  // If extension is provided, ensure extension also belongs to the matched format
  if (ext && !matchedRule.extensions.includes(ext)) {
    return `File extension "${ext}" does not match ${matchedRule.format} (${matchedRule.extensions.join('/')}).`;
  }

  if (file.size > matchedRule.maxBytes) {
    const actualMb = (file.size / MB).toFixed(2);
    return `"${file.name}" is too large (${actualMb} MB). ${matchedRule.format} (${matchedRule.extensions.join('/')}) files must be ${matchedRule.maxMb} MB or smaller.`;
  }

  return null;
}
