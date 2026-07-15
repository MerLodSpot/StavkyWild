import MarkdownIt from 'markdown-it';
import mdContainer from 'markdown-it-container';
import { UI_STRINGS } from './ui-strings.mjs';

const KNOWN_SHORTCODES = ['hypothesis', 'warning', 'note', 'checklist', 'cross-section', 'gallery'];

// Decorative only — the real description is the shortcode's markdown content,
// rendered as a visible <figcaption>. See ARCHITECTURE.md §9.
const CROSS_SECTION_SVG = `<svg class="md-cross-section__diagram" viewBox="0 0 400 160" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
  <rect x="0" y="0" width="400" height="160" fill="var(--color-paper)"/>
  <path d="M0,40 L120,40 L200,90 L260,110 L400,120 L400,160 L0,160 Z" fill="var(--color-limestone)"/>
  <path d="M0,40 L120,40 L160,60 L200,90 L260,110 L320,112 L400,112" fill="none" stroke="var(--color-sage)" stroke-width="2"/>
  <path d="M180,85 Q210,70 240,85 T300,95" fill="none" stroke="var(--color-clay)" stroke-width="3" stroke-linecap="round"/>
  <path d="M260,112 L400,140 L400,160 L260,160 Z" fill="var(--color-muted)" opacity="0.35"/>
</svg>`;

function pushError(env, message) {
  (env.errors ??= []).push(message);
}

function parseAttrs(info) {
  const attrs = {};
  const re = /(\w+)="([^"]*)"/g;
  let match;
  while ((match = re.exec(info))) {
    attrs[match[1]] = match[2];
  }
  return attrs;
}

function useContainer(md, name, { openTag, closeTag }) {
  md.use(mdContainer, name, {
    validate: (params) => params.trim().split(/\s+/)[0] === name,
    render(tokens, idx, _options, env) {
      const token = tokens[idx];
      if (token.nesting === 1) {
        const info = token.info.trim().slice(name.length).trim();
        return openTag(parseAttrs(info), env);
      }
      return closeTag(env);
    },
  });
}

function registerHypothesis(md) {
  useContainer(md, 'hypothesis', {
    openTag: (attrs, env) => {
      const strings = UI_STRINGS[env.locale];
      const title = (attrs.title || '').trim();
      if (!title) {
        pushError(env, 'Shortcode ::: hypothesis is missing title="..."');
      }
      const raw = attrs.likelihood;
      const parsed = Number(raw);
      const valid = raw !== undefined && Number.isInteger(parsed) && parsed >= 0 && parsed <= 100;
      if (!valid) {
        pushError(
          env,
          `Hypothesis "${title || '?'}" has invalid likelihood="${raw ?? ''}" (expected an integer 0-100)`,
        );
      }
      const likelihood = valid ? parsed : 0;
      const escTitle = md.utils.escapeHtml(title);
      return [
        `<div class="md-hypothesis" role="group" aria-label="${strings.hypothesisLabel}: ${escTitle}">`,
        `  <div class="md-hypothesis__header">`,
        `    <span class="md-hypothesis__badge" aria-hidden="true">${likelihood}%</span>`,
        `    <p class="md-hypothesis__title">${escTitle}</p>`,
        `  </div>`,
        `  <p class="md-hypothesis__probability-text visually-hidden">${strings.probabilityText(likelihood)}</p>`,
        `  <div class="md-hypothesis__body">`,
      ].join('\n');
    },
    closeTag: () => `  </div>\n</div>`,
  });
}

function registerCallout(md, name, labelKey) {
  useContainer(md, name, {
    openTag: (_attrs, env) => {
      const strings = UI_STRINGS[env.locale];
      return [
        `<div class="md-callout md-callout--${name}" role="note">`,
        `  <p class="md-callout__label">${strings[labelKey]}</p>`,
        `  <div class="md-callout__body">`,
      ].join('\n');
    },
    closeTag: () => `  </div>\n</div>`,
  });
}

function registerGallery(md) {
  useContainer(md, 'gallery', {
    openTag: () => `<div class="md-gallery">`,
    closeTag: () => `</div>`,
  });
}

function registerCrossSection(md) {
  useContainer(md, 'cross-section', {
    openTag: () => [`<figure class="md-cross-section">`, CROSS_SECTION_SVG, `  <figcaption>`].join('\n'),
    closeTag: () => `  </figcaption>\n</figure>`,
  });
}

function registerChecklist(md) {
  function checklistRule(state, startLine, endLine, silent) {
    const startPos = state.bMarks[startLine] + state.tShift[startLine];
    const firstLine = state.src.slice(startPos, state.eMarks[startLine]).trim();
    if (!/^:::\s*checklist\s*$/.test(firstLine)) return false;
    if (silent) return true;

    const items = [];
    let line = startLine + 1;
    let closed = false;
    while (line < endLine) {
      const pos = state.bMarks[line] + state.tShift[line];
      const text = state.src.slice(pos, state.eMarks[line]).trim();
      if (text === ':::') {
        closed = true;
        line++;
        break;
      }
      const itemMatch = /^-\s\[([ xX])\]\s+(.+)$/.exec(text);
      if (itemMatch) {
        items.push({ checked: itemMatch[1].toLowerCase() === 'x', text: itemMatch[2] });
      } else if (text.length > 0) {
        pushError(state.env, `Malformed checklist line (expected "- [ ] text"): "${text}"`);
      }
      line++;
    }
    if (!closed) {
      pushError(state.env, 'Shortcode ::: checklist is not closed with ":::"');
    }
    if (items.length === 0) {
      pushError(state.env, 'Shortcode ::: checklist has no items');
    }

    const token = state.push('checklist', '', 0);
    token.map = [startLine, line];
    token.meta = { items };
    state.line = line;
    return true;
  }

  md.block.ruler.before('fence', 'checklist', checklistRule);

  md.renderer.rules.checklist = (tokens, idx, _options, env) => {
    const strings = UI_STRINGS[env.locale];
    const { items } = tokens[idx].meta;
    const rendered = items
      .map((item) => {
        const cls = item.checked ? 'md-checklist__item md-checklist__item--done' : 'md-checklist__item';
        const doneSuffix = item.checked ? ` <span class="visually-hidden">${strings.checklistDone}</span>` : '';
        return [
          `  <li class="${cls}">`,
          `    <span class="md-checklist__box" aria-hidden="true"></span>`,
          `    <span class="md-checklist__text">${md.utils.escapeHtml(item.text)}${doneSuffix}</span>`,
          `  </li>`,
        ].join('\n');
      })
      .join('\n');
    return `<ul class="md-checklist">\n${rendered}\n</ul>\n`;
  };
}

function registerImages(md, photos) {
  md.renderer.rules.image = (tokens, idx, options, env, self) => {
    const token = tokens[idx];
    const id = token.attrGet('src') ?? '';
    const alt = self.renderInlineAsText(token.children, options, env);
    const caption = token.attrGet('title') || '';
    const photo = photos[id];

    if (!photo) {
      pushError(env, `Photo "${id}" is not registered in photos.registry.json`);
      return '';
    }
    if (!alt.trim()) {
      pushError(env, `Photo "${id}" is missing alt text — write ![description](${id})`);
    }

    (env.photoIds ??= []);
    if (!env.photoIds.includes(id)) env.photoIds.push(id);

    // First occurrence of a photo wins its caption — used to build the
    // locale's gallery, which has no markdown context of its own to draw
    // alt text/captions from (see scripts/lib/content-pipeline.mjs).
    (env.photoCaptions ??= {});
    if (!env.photoCaptions[id]) {
      env.photoCaptions[id] = { alt, caption };
    }

    const strings = UI_STRINGS[env.locale];
    const escAlt = md.utils.escapeHtml(alt);
    const figcaption = caption ? `\n  <figcaption>${md.utils.escapeHtml(caption)}</figcaption>` : '';

    return [
      `<figure class="md-figure">`,
      `  <button type="button" class="md-figure__trigger" data-lightbox="${id}" aria-label="${strings.openPhoto}: ${escAlt}">`,
      `    <img src="${photo.file}" alt="${escAlt}" width="${photo.width}" height="${photo.height}" loading="lazy" decoding="async">`,
      `  </button>${figcaption}`,
      `</figure>`,
    ].join('\n');
  };

  // A paragraph containing only image(s) — e.g. one photo on its own line,
  // or several inside ::: gallery separated by plain newlines — is unwrapped
  // so the <figure> above renders as a block element instead of being
  // invalidly nested inside a <p>. A photo mixed into running prose has no
  // valid place to put a block-level <figure>, so that's a build error
  // instead of silently invalid HTML.
  md.core.ruler.push('unwrap-lone-image-paragraphs', (state) => {
    const tokens = state.tokens;
    const isBlank = (child) => child.type === 'softbreak' || (child.type === 'text' && child.content.trim() === '');

    for (let i = tokens.length - 2; i >= 1; i--) {
      const inline = tokens[i];
      if (inline.type !== 'inline') continue;
      const children = inline.children || [];
      const hasImage = children.some((child) => child.type === 'image');
      if (!hasImage) continue;

      const isImagesOnly = children.every((child) => child.type === 'image' || isBlank(child));
      if (!isImagesOnly) {
        const firstImage = children.find((child) => child.type === 'image');
        pushError(
          state.env,
          `Photo "${firstImage.attrGet('src')}" must be on its own line, not mixed with other text in the same paragraph`,
        );
        continue;
      }

      if (tokens[i - 1]?.type === 'paragraph_open' && tokens[i + 1]?.type === 'paragraph_close') {
        tokens.splice(i + 1, 1);
        tokens.splice(i - 1, 1);
      }
    }
  });
}

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
}

function registerHeadings(md) {
  md.core.ruler.push('headings', (state) => {
    const tokens = state.tokens;
    const usedIds = new Set();
    let seenH2 = false;

    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      if (token.type !== 'heading_open') continue;

      const level = Number(token.tag.slice(1));
      const inline = tokens[i + 1];
      const text = inline ? inline.content : '';

      if (level === 1) {
        pushError(state.env, `Markdown body must not contain an H1 ("# ${text}") — the page title comes from frontmatter`);
        continue;
      }
      if (level > 3) {
        pushError(state.env, `Heading level H${level} ("${text}") is not allowed — only H2/H3 are supported`);
        continue;
      }
      if (level === 3 && !seenH2) {
        pushError(state.env, `H3 ("${text}") appears before any H2 — headings must not skip levels`);
      }
      if (level === 2) seenH2 = true;

      let id = slugify(text) || 'section';
      let unique = id;
      let n = 2;
      while (usedIds.has(unique)) unique = `${id}-${n++}`;
      usedIds.add(unique);
      token.attrSet('id', unique);

      (state.env.headings ??= []).push({ id: unique, level, text });
    }
  });
}

function registerTables(md) {
  // Wrap tables in a horizontally-scrollable container — the source content
  // has several wide tables (zones, species, impact summary) that must not
  // force the page itself to scroll sideways on mobile.
  md.renderer.rules.table_open = () => '<div class="md-table-wrap"><table>';
  md.renderer.rules.table_close = () => '</table></div>';

  // markdown-it's default table renderer doesn't set scope on header cells.
  md.renderer.rules.th_open = (tokens, idx, options, _env, self) => {
    tokens[idx].attrSet('scope', 'col');
    return self.renderToken(tokens, idx, options);
  };
}

export function findUnknownShortcodes(body) {
  const errors = [];
  // [ \t]*, not \s* — \s matches newlines too, so a bare closing `:::` right
  // before a blank line and then a Latin-script paragraph (e.g. "People…")
  // was matching as if ":::People" were an opening fence. Only ever surfaced
  // once Latin-script (en/de) content existed — Cyrillic prose doesn't match
  // [A-Za-z-]. Real bug, not a content formatting issue: name must stay on
  // the same line as the fence.
  const re = /^:::[ \t]*([A-Za-z-]+)/gm;
  let match;
  while ((match = re.exec(body))) {
    if (!KNOWN_SHORTCODES.includes(match[1])) {
      errors.push(`Unknown shortcode ":::${match[1]}" — known shortcodes: ${KNOWN_SHORTCODES.join(', ')}`);
    }
  }
  return errors;
}

export function createMarkdownRenderer(photos) {
  const md = new MarkdownIt({ html: false, linkify: true, typographer: false });

  registerHypothesis(md);
  registerCallout(md, 'warning', 'warningLabel');
  registerCallout(md, 'note', 'noteLabel');
  registerGallery(md);
  registerCrossSection(md);
  registerChecklist(md);
  registerImages(md, photos);
  registerHeadings(md);
  registerTables(md);

  return md;
}

/** Renders one markdown file body. `env.locale` must be set beforehand. */
export function renderPage(md, body, locale) {
  const env = { locale, errors: [], headings: [], photoIds: [], photoCaptions: {} };
  const html = md.render(body, env);
  return {
    html,
    headings: env.headings,
    photoIds: env.photoIds,
    photoCaptions: env.photoCaptions,
    errors: env.errors,
  };
}
