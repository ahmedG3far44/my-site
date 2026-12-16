import crypto from 'crypto';
import { ISiteConfig } from '../models/SiteConfig';

export function buildUniqueWallpaperId(key: string): string {
  return `custom-${crypto.createHash('sha256').update(key).digest('hex').slice(0, 16)}`;
}

/**
 * Repairs any duplicate wallpaper IDs (such as legacy prefix-sliced IDs from Cloudinary sync)
 * so every wallpaper in SiteConfig has a strictly unique ID and can be individually selected.
 */
export async function ensureUniqueWallpaperIds(config: ISiteConfig | null): Promise<boolean> {
  if (!config || !Array.isArray(config.wallpapers) || config.wallpapers.length === 0) {
    return false;
  }

  const seenIds = new Set<string>();
  const idCounts = new Map<string, number>();
  for (const wp of config.wallpapers) {
    idCounts.set(wp.id, (idCounts.get(wp.id) || 0) + 1);
  }

  let changed = false;
  const oldActiveId = config.activeWallpaperId;
  let newActiveId = oldActiveId;

  for (let i = 0; i < config.wallpapers.length; i++) {
    const wp = config.wallpapers[i];
    const isDuplicateId = (idCounts.get(wp.id) || 0) > 1;

    if (isDuplicateId || seenIds.has(wp.id)) {
      const seedKey = wp.publicId || wp.url || `${wp.name}-${i}`;
      let nextId = buildUniqueWallpaperId(seedKey);
      let suffix = 1;
      while (seenIds.has(nextId)) {
        nextId = buildUniqueWallpaperId(`${seedKey}-${suffix++}`);
      }

      if (oldActiveId === wp.id && newActiveId === oldActiveId) {
        newActiveId = nextId;
      }

      wp.id = nextId;
      changed = true;
    }

    seenIds.add(wp.id);
  }

  if (!config.wallpapers.some((w) => w.id === newActiveId)) {
    newActiveId = config.wallpapers[0]?.id || 'preset-aurora';
    changed = true;
  }

  if (newActiveId !== config.activeWallpaperId) {
    config.activeWallpaperId = newActiveId;
    changed = true;
  }

  if (changed) {
    config.markModified('wallpapers');
    await config.save();
  }

  return changed;
}
