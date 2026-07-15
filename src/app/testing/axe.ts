import axe from 'axe-core';

/**
 * jsdom does no layout/paint, so axe's `color-contrast` check is unreliable
 * there (frequently false-positive/false-negative) — real contrast is
 * verified separately via WCAG relative-luminance ratios computed by hand
 * for every token pair, documented in app/styles/_tokens.scss.
 */
export async function expectNoA11yViolations(container: Element): Promise<void> {
  const results = await axe.run(container, {
    rules: {
      'color-contrast': { enabled: false },
    },
  });

  if (results.violations.length === 0) return;

  const message = results.violations
    .map((v) => `${v.id} (${v.impact}): ${v.help}\n  ${v.nodes.map((n) => n.target.join(' ')).join('\n  ')}`)
    .join('\n\n');
  throw new Error(`Accessibility violations found:\n\n${message}`);
}
