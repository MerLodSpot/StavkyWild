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

async function setup(filesByPath, { photos = DEFAULT_PHOTOS } = {}) {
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
  const result = await buildAll({ contentDir: path.join(root, 'content'), outDir, registryPath });
  return { result, outDir };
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
});

describe('buildAll: markdown body validation', () => {
  it('rejects an unknown shortcode', async () => {
    const { result } = await setup({
      'content/uk/overview.md': page({}, '::: mystery\ntext\n:::\n'),
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/Unknown shortcode/);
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
