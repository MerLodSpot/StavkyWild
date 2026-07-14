export interface ImageVariant {
  readonly file: string;
  readonly width: number;
  readonly format: 'webp' | 'jpeg' | 'png';
}

export interface PhotoAsset {
  /** Id used to reference the photo from markdown content, e.g. `![alt](panorama)`. */
  readonly id: string;
  readonly file: string;
  readonly width: number;
  readonly height: number;
  /** Populated once compressed web variants exist; absent during development. */
  readonly srcset?: readonly ImageVariant[];
}

/**
 * Alt text/caption for a photo, per locale — generated from wherever that
 * photo is first used in that locale's published content (there is no
 * per-locale text in photos.registry.json itself, which is purely
 * technical/locale-independent). See generated/<locale>/photo-captions.ts.
 */
export interface PhotoCaption {
  readonly alt: string;
  readonly caption: string;
}
