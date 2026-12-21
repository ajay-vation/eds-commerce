const SIZES = new Set(['sm', 'md', 'lg']);
const TARGETS = new Set(['_self', '_blank']);

/** Builds <p class="button-wrapper"><a class="button ..."> */
export function buildCta(link, variant = '', size = '', target = '', { wrap = false } = {}) {
  const href = link?.getAttribute?.('href') || link?.href || '#';
  const text = (link?.textContent || '').trim() || href;
  const title = (link?.getAttribute?.('title') || link?.title || text).trim();

  const a = document.createElement('a');
  a.href = href;
  a.textContent = text;
  a.title = title;

  const classes = ['button'];
  if (variant) classes.push(...String(variant).trim().split(/\s+/));
  if (size) classes.push(...String(size).trim().split(/\s+/));
  a.className = [...new Set(classes.filter(Boolean))].join(' ');

  if (target === '_blank') {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  } else if (target) {
    a.target = target;
  }

  if (!wrap) return a;

  const wrapper = document.createElement('div');
  wrapper.className = 'button-wrapper';
  wrapper.append(a);
  return wrapper;
}

/**
 * Nested items: expects trailing cells [link, variant, size, target]
 * ONLY when explicitly marked (e.g. data-cta-fields) or when all 4 cells match.
 */
export function decorateCtas(main) {
  if (!main) return;

  main.querySelectorAll('.block:not(.cta) > div').forEach((row) => {
    const cells = [...row.children];
    if (cells.length < 4) return;

    const [linkCell, vCell, sCell, tCell] = cells.slice(-4);
    const link = linkCell.querySelector('a[href]');
    if (!link) return;

    const variant = vCell.textContent.trim();
    const size = sCell.textContent.trim();
    const target = tCell.textContent.trim();

    // Only consume trailing cells if target is an explicit target token
    // so unrelated 4-column blocks aren't accidentally stripped.
    if (!TARGETS.has(target)) return;
    if (size && !SIZES.has(size)) return;

    [vCell, sCell, tCell].forEach((c) => c.remove());
    linkCell.replaceChildren(buildCta(link, variant, size, target));
  });
}
