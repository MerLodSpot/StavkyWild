import { Service, computed, signal } from '@angular/core';

@Service()
export class LightboxService {
  private readonly photoIds = signal<readonly string[]>([]);
  private readonly index = signal(0);

  readonly isOpen = signal(false);
  readonly currentPhotoId = computed(() => this.photoIds()[this.index()]);
  readonly hasMultiple = computed(() => this.photoIds().length > 1);

  open(photoIds: readonly string[], startId: string): void {
    const startIndex = photoIds.indexOf(startId);
    this.photoIds.set(photoIds);
    this.index.set(startIndex >= 0 ? startIndex : 0);
    this.isOpen.set(true);
  }

  close(): void {
    this.isOpen.set(false);
  }

  next(): void {
    const ids = this.photoIds();
    if (ids.length === 0) return;
    this.index.update((i) => (i + 1) % ids.length);
  }

  prev(): void {
    const ids = this.photoIds();
    if (ids.length === 0) return;
    this.index.update((i) => (i - 1 + ids.length) % ids.length);
  }
}
