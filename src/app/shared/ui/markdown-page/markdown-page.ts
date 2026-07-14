import { Component, ElementRef, OnDestroy, OnInit, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { LightboxService } from '../../../core/services/lightbox.service';

@Component({
  selector: 'app-markdown-page',
  template: `<div [innerHTML]="trustedHtml()"></div>`,
})
export class MarkdownPage implements OnInit, OnDestroy {
  readonly html = input.required<string>();
  readonly photoIds = input<readonly string[]>([]);

  private readonly sanitizer = inject(DomSanitizer);
  private readonly lightbox = inject(LightboxService);
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  // Safe to bypass sanitization: `html` is produced entirely at build time
  // by scripts/build-content.mjs from our own content/*.md, never from user
  // input at runtime — see ARCHITECTURE.md §3.
  protected readonly trustedHtml = computed(() => this.sanitizer.bypassSecurityTrustHtml(this.html()));

  // Angular directives don't run on content set via [innerHTML], so photo
  // triggers are wired with one delegated listener on the host instead of
  // per-button bindings. Delegation also means content swapping on
  // navigation (a fresh `html` value) needs no re-wiring.
  private readonly onClick = (event: Event): void => {
    const trigger = (event.target as HTMLElement).closest<HTMLElement>('[data-lightbox]');
    if (!trigger) return;
    const id = trigger.dataset['lightbox'];
    if (id) this.lightbox.open(this.photoIds(), id);
  };

  ngOnInit(): void {
    this.elementRef.nativeElement.addEventListener('click', this.onClick);
  }

  ngOnDestroy(): void {
    this.elementRef.nativeElement.removeEventListener('click', this.onClick);
  }
}
