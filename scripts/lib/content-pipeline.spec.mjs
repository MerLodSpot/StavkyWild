import { mkdtemp, writeFile, mkdir, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it, expect, afterEach } from 'vitest';
import { buildAll } from './content-pipeline.mjs';

const DEFAULT_PHOTOS = {
  panorama: { id: 'panorama', file: '/images/panorama.jpg', width: 1536, height: 1152 },
};

let tmpRoots = [];

afterEach(async () => {
  await Promise.all(tmpRoots.map((dir) => rm(dir, { recursive: true, force: true })));
  tmpRoots = [];
});

async function setup(filesByPath, { photos = DEFAULT_PHOTOS, siteUrl } = {}) {
  const root = await mkdtemp(path.join(tmpdir(), 'content-pipeline-'));
  tmpRoots.push(root);

  for (const [relPath, contents] of Object.entries(filesByPath)) {
    const filePath = path.join(root, relPath);
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, contents, 'utf8');
  }

  const registryPath = path.join(root, 'photos.registry.json');
  await writeFile(registryPath, JSON.stringify(photos), 'utf8');

  const outDir = path.join(root, 'generated');
  const publicDir = path.join(root, 'public');
  const siteConfigPath = path.join(root, 'site.json');

  const buildOptions = { contentDir: path.join(root, 'content'), outDir, registryPath };
  if (siteUrl) {
    await writeFile(siteConfigPath, JSON.stringify({ url: siteUrl }), 'utf8');
    Object.assign(buildOptions, { publicDir, siteConfigPath });
  }

  const result = await buildAll(buildOptions);
  return { result, outDir, publicDir };
}

function page(frontmatterExtra, body) {
  const fm = {
    title: 'Заголовок',
    description: 'Опис сторінки',
    slug: 'overview',
    order: 1,
    published: true,
    updated: '2026-07-14',
    ...frontmatterExtra,
  };
  const yaml = Object.entries(fm)
    .map(([key, value]) => `${key}: ${typeof value === 'string' ? JSON.stringify(value) : value}`)
    .join('\n');
  return `---\n${yaml}\n---\n${body}`;
}

describe('buildAll: happy path', () => {
  it('builds a valid minimal page', async () => {
    const { result } = await setup({
      'content/uk/overview.md': page({}, '## Розділ\n\nЗвичайний текст.\n'),
    });
    expect(result.ok).toBe(true);
    expect(result.pageCount).toBe(1);
  });

  it('excludes published:false pages from the manifest but still generates their module', async () => {
    const { result, outDir } = await setup({
      'content/uk/research.md': page({ slug: 'research', published: false }, '## Розділ\n\nТекст.\n'),
    });
    expect(result.ok).toBe(true);

    const manifest = await readFile(path.join(outDir, 'manifest.ts'), 'utf8');
    expect(manifest).not.toContain('"slug": "research"');

    const moduleContent = await readFile(path.join(outDir, 'uk', 'research.ts'), 'utf8');
    expect(moduleContent).toContain('"slug": "research"');

    const loaders = await readFile(path.join(outDir, 'loaders.ts'), 'utf8');
    expect(loaders).not.toContain("'uk/research'");
  });

  it('generates a loader thunk for every published page, keyed "locale/slug"', async () => {
    const { result, outDir } = await setup({
      'content/uk/overview.md': page({}, '## Розділ\n\nТекст.\n'),
    });
    expect(result.ok).toBe(true);

    const loaders = await readFile(path.join(outDir, 'loaders.ts'), 'utf8');
    expect(loaders).toContain("'uk/overview': () => import('./uk/overview').then((m) => m.default),");
  });

  it('orders published pages in the manifest by "order"', async () => {
    const { result, outDir } = await setup({
      'content/uk/second.md': page({ slug: 'second', order: 2, title: 'Другий' }, 'Текст'),
      'content/uk/first.md': page({ slug: 'first', order: 1, title: 'Перший' }, 'Текст'),
    });
    expect(result.ok).toBe(true);

    const manifest = await readFile(path.join(outDir, 'manifest.ts'), 'utf8');
    expect(manifest.indexOf('"first"')).toBeLessThan(manifest.indexOf('"second"'));
  });

  it('includes the hero photo id even when not referenced in the body', async () => {
    const { result, outDir } = await setup({
      'content/uk/overview.md': page({ hero: 'panorama' }, '## Розділ\n\nТекст без фото.\n'),
    });
    expect(result.ok).toBe(true);

    const moduleContent = await readFile(path.join(outDir, 'uk', 'overview.ts'), 'utf8');
    expect(moduleContent).toMatch(/"photoIds":\s*\[\s*"panorama"\s*\]/);
  });

  it('accepts an unquoted YAML date for "updated" (parsed as a Date, not a string)', async () => {
    const raw =
      '---\ntitle: "T"\ndescription: "D"\nslug: "overview"\norder: 1\npublished: true\nupdated: 2026-07-14\n---\nТекст\n';
    const { result, outDir } = await setup({ 'content/uk/overview.md': raw });
    expect(result.ok).toBe(true);

    const moduleContent = await readFile(path.join(outDir, 'uk', 'overview.ts'), 'utf8');
    expect(moduleContent).toContain('"updated": "2026-07-14"');
  });

  it('unwraps a paragraph containing two images with no blank line between them (::: gallery style)', async () => {
    const { result, outDir } = await setup(
      {
        'content/uk/overview.md': page(
          {},
          '## Розділ\n\n::: gallery\n![перше](panorama)\n![друге](second)\n:::\n',
        ),
      },
      {
        photos: {
          panorama: { id: 'panorama', file: '/images/panorama.jpg', width: 1536, height: 1152 },
          second: { id: 'second', file: '/images/second.jpg', width: 1000, height: 1000 },
        },
      },
    );
    expect(result.ok).toBe(true);

    const moduleContent = await readFile(path.join(outDir, 'uk', 'overview.ts'), 'utf8');
    expect(moduleContent).not.toMatch(/<p>\\?"?\s*<figure/);
    expect(moduleContent).toContain('data-lightbox=\\"panorama\\"');
    expect(moduleContent).toContain('data-lightbox=\\"second\\"');
  });

  it('rejects a photo mixed into running prose instead of on its own line', async () => {
    const { result } = await setup({
      'content/uk/overview.md': page({}, '## Розділ\n\nДивіться ![опис](panorama) тут.\n'),
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/must be on its own line/);
  });
});

describe('buildAll: frontmatter validation', () => {
  it('rejects a page missing a required field', async () => {
    const raw = '---\ntitle: "T"\ndescription: "D"\nslug: "overview"\norder: 1\npublished: true\n---\nТекст\n';
    const { result } = await setup({ 'content/uk/overview.md': raw });
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/updated/);
  });

  it('rejects an unknown frontmatter field', async () => {
    const { result } = await setup({
      'content/uk/overview.md': page({ mystery: 'x' }, 'Текст'),
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/mystery/);
  });

  it('rejects a frontmatter slug that does not match the filename', async () => {
    const { result } = await setup({
      'content/uk/overview.md': page({ slug: 'geology' }, 'Текст'),
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/does not match filename/);
  });

  it('rejects a hero referencing an unregistered photo', async () => {
    const { result } = await setup({
      'content/uk/overview.md': page({ hero: 'nope' }, 'Текст'),
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/hero.*nope/i);
  });

  it('rejects the reserved "gallery" slug', async () => {
    const { result } = await setup({
      'content/uk/gallery.md': page({ slug: 'gallery' }, 'Текст'),
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/reserved/);
  });
});

describe('buildAll: markdown body validation', () => {
  it('rejects an unknown shortcode', async () => {
    const { result } = await setup({
      'content/uk/overview.md': page({}, '::: mystery\ntext\n:::\n'),
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/Unknown shortcode/);
  });

  // Regression: a bare closing `:::` followed by a blank line and then a
  // Latin-script paragraph was misread as an opening fence for a shortcode
  // named after the paragraph's first word (":::People", ":::An", …) —
  // \s* in the detector regex matched across the newlines. Only reproduces
  // with Latin-script prose; Cyrillic doesn't match [A-Za-z-].
  it('does not mistake a closing ::: + blank line + Latin paragraph for a shortcode', async () => {
    const { result } = await setup({
      'content/uk/overview.md': page({}, '::: note\ntext\n:::\n\nPeople keep visiting the site.\n'),
    });
    expect(result.ok).toBe(true);
  });

  it('rejects an H1 in the markdown body', async () => {
    const { result } = await setup({
      'content/uk/overview.md': page({}, '# Заголовок\n\nТекст\n'),
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/H1/);
  });

  it('rejects an H3 that appears before any H2', async () => {
    const { result } = await setup({
      'content/uk/overview.md': page({}, '### Підрозділ\n\nТекст\n'),
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/before any H2/);
  });

  it('rejects an image referencing an unregistered photo id', async () => {
    const { result } = await setup({
      'content/uk/overview.md': page({}, '![опис](ghost)\n'),
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/ghost.*not registered/);
  });

  it('rejects an image with empty alt text', async () => {
    const { result } = await setup({
      'content/uk/overview.md': page({}, '![](panorama)\n'),
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/missing alt text/);
  });

  it('rejects a content directory whose name is not a recognized locale', async () => {
    const { result } = await setup({
      'content/ua/overview.md': page({}, 'Текст'),
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/not a recognized locale/);
  });
});

describe('buildAll: hypothesis shortcode', () => {
  it('renders a valid hypothesis with a likelihood badge', async () => {
    const { result, outDir } = await setup({
      'content/uk/overview.md': page(
        {},
        '## Розділ\n\n::: hypothesis likelihood="70" title="Вапняк"\nОпис гіпотези.\n:::\n',
      ),
    });
    expect(result.ok).toBe(true);

    const moduleContent = await readFile(path.join(outDir, 'uk', 'overview.ts'), 'utf8');
    expect(moduleContent).toContain('70%');
    expect(moduleContent).toContain('Вапняк');
  });

  it('rejects an out-of-range likelihood', async () => {
    const { result } = await setup({
      'content/uk/overview.md': page({}, '## Розділ\n\n::: hypothesis likelihood="140" title="Х"\nТекст.\n:::\n'),
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/invalid likelihood/);
  });

  it('rejects a missing title', async () => {
    const { result } = await setup({
      'content/uk/overview.md': page({}, '## Розділ\n\n::: hypothesis likelihood="50"\nТекст.\n:::\n'),
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/missing title/);
  });
});

describe('buildAll: tables', () => {
  it('wraps tables in a scrollable container and adds scope="col" to header cells', async () => {
    const body = '## Розділ\n\n| Зона | Характеристика |\n|---|---|\n| Низина | волога |\n';
    const { result, outDir } = await setup({
      'content/uk/overview.md': page({}, body),
    });
    expect(result.ok).toBe(true);

    const moduleContent = await readFile(path.join(outDir, 'uk', 'overview.ts'), 'utf8');
    expect(moduleContent).toContain('md-table-wrap');
    expect(moduleContent).toContain('scope=\\"col\\"');
  });
});

describe('buildAll: checklist shortcode', () => {
  it('renders checked and unchecked items', async () => {
    const { result, outDir } = await setup({
      'content/uk/overview.md': page(
        {},
        '## Розділ\n\n::: checklist\n- [ ] Тест оцтом\n- [x] Виміряти площу\n:::\n',
      ),
    });
    expect(result.ok).toBe(true);

    const moduleContent = await readFile(path.join(outDir, 'uk', 'overview.ts'), 'utf8');
    expect(moduleContent).toContain('md-checklist__item--done');
    expect(moduleContent).toContain('Тест оцтом');
  });

  it('rejects a malformed checklist line', async () => {
    const { result } = await setup({
      'content/uk/overview.md': page({}, '## Розділ\n\n::: checklist\nnot a checklist item\n:::\n'),
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/Malformed checklist line/);
  });

  it('rejects an empty checklist', async () => {
    const { result } = await setup({
      'content/uk/overview.md': page({}, '## Розділ\n\n::: checklist\n:::\n'),
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/no items/);
  });
});

describe('buildAll: photo captions for the gallery', () => {
  it('captures alt text and caption from the first use of a photo', async () => {
    const { result, outDir } = await setup({
      'content/uk/overview.md': page({}, '## Розділ\n\n![Панорама ділянки](panorama "Червень 2026")\n'),
    });
    expect(result.ok).toBe(true);

    const captions = await readFile(path.join(outDir, 'uk', 'photo-captions.ts'), 'utf8');
    expect(captions).toContain('"alt": "Панорама ділянки"');
    expect(captions).toContain('"caption": "Червень 2026"');
  });

  it('does not pull captions from an unpublished page', async () => {
    const { result, outDir } = await setup({
      'content/uk/overview.md': page(
        { published: false },
        '## Розділ\n\n![Панорама ділянки](panorama "Червень 2026")\n',
      ),
    });
    expect(result.ok).toBe(true);

    const captions = await readFile(path.join(outDir, 'uk', 'photo-captions.ts'), 'utf8');
    expect(captions).not.toContain('panorama');
  });

  it('keeps the caption from the earliest-order page when a photo is used on more than one page', async () => {
    const { result, outDir } = await setup({
      'content/uk/second.md': page(
        { slug: 'second', order: 2, title: 'Другий' },
        '## Розділ\n\n![Пізніший опис](panorama)\n',
      ),
      'content/uk/first.md': page(
        { slug: 'first', order: 1, title: 'Перший' },
        '## Розділ\n\n![Ранній опис](panorama)\n',
      ),
    });
    expect(result.ok).toBe(true);

    const captions = await readFile(path.join(outDir, 'uk', 'photo-captions.ts'), 'utf8');
    expect(captions).toContain('"alt": "Ранній опис"');
    expect(captions).not.toContain('Пізніший опис');
  });
});

describe('buildAll: sitemap.xml and robots.txt', () => {
  it('is skipped when publicDir/siteConfigPath are not provided', async () => {
    const { result, publicDir } = await setup({
      'content/uk/overview.md': page({}, 'Текст'),
    });
    expect(result.ok).toBe(true);
    await expect(readFile(path.join(publicDir, 'sitemap.xml'), 'utf8')).rejects.toThrow();
  });

  it('lists every published page plus the gallery, and skips unpublished pages', async () => {
    const { result, publicDir } = await setup(
      {
        'content/uk/overview.md': page({}, 'Текст'),
        'content/uk/geology.md': page({ slug: 'geology', order: 2, title: 'Геологія' }, 'Текст'),
        'content/uk/research.md': page({ slug: 'research', order: 3, published: false }, 'Текст'),
      },
      { siteUrl: 'https://example.test' },
    );
    expect(result.ok).toBe(true);

    const sitemap = await readFile(path.join(publicDir, 'sitemap.xml'), 'utf8');
    expect(sitemap).toContain('<loc>https://example.test/uk</loc>');
    expect(sitemap).toContain('<loc>https://example.test/uk/geology</loc>');
    expect(sitemap).toContain('<loc>https://example.test/uk/gallery</loc>');
    expect(sitemap).not.toContain('research');
    expect(sitemap).toContain('<lastmod>2026-07-14</lastmod>');
  });

  it('does not include a gallery entry for a locale with no overview', async () => {
    const { result, publicDir } = await setup(
      { 'content/uk/overview.md': page({}, 'Текст') },
      { siteUrl: 'https://example.test' },
    );
    expect(result.ok).toBe(true);

    const sitemap = await readFile(path.join(publicDir, 'sitemap.xml'), 'utf8');
    expect(sitemap).not.toContain('/en/gallery');
    expect(sitemap).not.toContain('/de/gallery');
  });

  it('points robots.txt at the sitemap', async () => {
    const { result, publicDir } = await setup(
      { 'content/uk/overview.md': page({}, 'Текст') },
      { siteUrl: 'https://example.test' },
    );
    expect(result.ok).toBe(true);

    const robots = await readFile(path.join(publicDir, 'robots.txt'), 'utf8');
    expect(robots).toContain('Sitemap: https://example.test/sitemap.xml');
    expect(robots).toContain('Allow: /');
  });
});

describe('buildAll: locale parity (ARCHITECTURE.md §3.6, stage 9)', () => {
  it('passes when a single locale has content (no other locale to compare against)', async () => {
    const { result } = await setup({
      'content/uk/overview.md': page({}, 'Текст'),
      'content/uk/geology.md': page({ slug: 'geology', order: 2 }, 'Текст'),
    });
    expect(result.ok).toBe(true);
  });

  it('fails when a second locale is missing a page the first one has', async () => {
    const { result } = await setup({
      'content/uk/overview.md': page({}, 'Текст'),
      'content/uk/geology.md': page({ slug: 'geology', order: 2 }, 'Текст'),
      'content/en/overview.md': page({}, 'Text'),
      // en has no geology.md
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/"geology".*missing in en/);
  });

  it('passes when every locale with content has the same slugs, published or not', async () => {
    const { result } = await setup({
      'content/uk/overview.md': page({}, 'Текст'),
      'content/uk/research.md': page({ slug: 'research', order: 2, published: false }, 'Текст'),
      'content/en/overview.md': page({}, 'Text'),
      'content/en/research.md': page({ slug: 'research', order: 2, published: false }, 'Text'),
    });
    expect(result.ok).toBe(true);
  });
});
