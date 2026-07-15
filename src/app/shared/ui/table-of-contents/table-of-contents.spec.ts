import { TestBed } from '@angular/core/testing';
import type { Heading } from '../../../core/models/content.model';
import { TableOfContents } from './table-of-contents';

describe('TableOfContents', () => {
  function render(headings: readonly Heading[]) {
    const fixture = TestBed.createComponent(TableOfContents);
    fixture.componentRef.setInput('headings', headings);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('renders nothing for zero headings', () => {
    const el = render([]);
    expect(el.querySelector('nav')).toBeNull();
  });

  it('renders nothing for a single heading (a TOC with one entry is not useful)', () => {
    const el = render([{ id: 'a', level: 2, text: 'A' }]);
    expect(el.querySelector('nav')).toBeNull();
  });

  it('renders a linked list for two or more headings', () => {
    const el = render([
      { id: 'intro', level: 2, text: 'Вступ' },
      { id: 'details', level: 3, text: 'Деталі' },
    ]);
    const links = Array.from(el.querySelectorAll('a'));
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['#intro', '#details']);
    expect(links.map((a) => a.textContent)).toEqual(['Вступ', 'Деталі']);
  });

  it('marks level-3 headings as sub-items, not level-2', () => {
    const el = render([
      { id: 'a', level: 2, text: 'A' },
      { id: 'b', level: 3, text: 'B' },
    ]);
    const items = el.querySelectorAll('li');
    expect(items[0].classList.contains('toc__item--sub')).toBe(false);
    expect(items[1].classList.contains('toc__item--sub')).toBe(true);
  });
});
