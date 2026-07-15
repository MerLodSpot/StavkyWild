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
 * Photos are compressed WebP directly (`file` points straight at the
 * `.webp`) rather than via `srcset` — WebP has near-universal browser
 * support, so a same-format fallback variant wasn't worth the extra
 * complexity. `srcset`/`ImageVariant` stay in the model for a future
 * responsive-width variant (thumbnail vs. full-size), not format fallback.
 */
export const PHOTOS: Record<string, PhotoAsset> = photosData;
