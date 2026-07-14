import photosData from './photos.registry.json';
import type { PhotoAsset } from '../models/photo.model';

/**
 * Single source of truth for photo dimensions/paths, shared by the Angular
 * app and scripts/build-content.mjs (which reads photos.registry.json
 * directly, since it runs outside the TypeScript build).
 *
 * Dimensions are the real pixel size of the files in public/images/ —
 * required so NgOptimizedImage and the markdown build step can reserve
 * layout space and avoid content shifting while images load.
 *
 * `srcset` is left unset until compressed WebP variants are prepared;
 * only photos.registry.json changes when that happens, markdown content
 * stays untouched.
 */
export const PHOTOS: Record<string, PhotoAsset> = photosData;
