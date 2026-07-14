import { TestBed } from '@angular/core/testing';
import { LightboxService } from './lightbox.service';

describe('LightboxService', () => {
  let service: LightboxService;

  beforeEach(() => {
    service = TestBed.inject(LightboxService);
  });

  it('starts closed with no current photo', () => {
    expect(service.isOpen()).toBe(false);
    expect(service.currentPhotoId()).toBeUndefined();
  });

  it('opens at the given photo and reports whether there is more than one', () => {
    service.open(['a', 'b', 'c'], 'b');
    expect(service.isOpen()).toBe(true);
    expect(service.currentPhotoId()).toBe('b');
    expect(service.hasMultiple()).toBe(true);
  });

  it('falls back to the first photo when the requested id is not in the list', () => {
    service.open(['a', 'b'], 'not-there');
    expect(service.currentPhotoId()).toBe('a');
  });

  it('reports hasMultiple as false for a single-photo list', () => {
    service.open(['solo'], 'solo');
    expect(service.hasMultiple()).toBe(false);
  });

  it('wraps around in both directions', () => {
    service.open(['a', 'b', 'c'], 'c');
    service.next();
    expect(service.currentPhotoId()).toBe('a');
    service.prev();
    expect(service.currentPhotoId()).toBe('c');
  });

  it('close() sets isOpen to false without touching the current photo', () => {
    service.open(['a', 'b'], 'b');
    service.close();
    expect(service.isOpen()).toBe(false);
    expect(service.currentPhotoId()).toBe('b');
  });

  it('next()/prev() are no-ops when nothing has been opened', () => {
    expect(() => service.next()).not.toThrow();
    expect(() => service.prev()).not.toThrow();
    expect(service.currentPhotoId()).toBeUndefined();
  });
});
