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
