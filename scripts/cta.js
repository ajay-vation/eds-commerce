const SIZES = ['sm', 'md', 'lg'];
const TARGETS = ['_self', '_blank'];
const VARIANT_RE = /^((primary|secondary|tertiary)-(filled|outline)|ghost|text-link|inverse|danger)$/;

export function getIconElement(cell, className) {
  if (!cell) return null;
  const existing = cell.querySelector('img');
  if (existing) {
    const img = existing.cloneNode(true);
    img.classList.add('icon', className);
    img.alt = img.alt || '';
    img.setAttribute('aria-hidden', 'true');
    return img;
  }
  const link = cell.querySelector('a[href]');
  const src = link?.getAttribute('href') || cell.textContent?.trim() || '';
  if (!src) return null;
  const img = document.createElement('img');
  img.src = src;
  img.alt = '';
  img.setAttribute('aria-hidden', 'true');
  img.className = `icon ${className}`;
  return img;
}

export function buildCta(link, variant, size, target, iconBeforeCell, iconAfterCell) {
  const a = document.createElement('a');
  a.href = link.href;
  a.textContent = link.textContent.trim();
  a.title = link.title || a.textContent;
  a.className = `button ${variant || 'primary-filled'} ${size || 'md'}`;
  if (target === '_blank') {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  const before = getIconElement(iconBeforeCell, 'icon-before');
  const after = getIconElement(iconAfterCell, 'icon-after');
  if (before) a.prepend(before);
  if (after) a.append(after);

  const p = document.createElement('p');
  p.className = 'button-wrapper';
  p.append(a);
  return p;
}

/** Item rows: CTA fields are the last 6 cells (link, variant, size, target, icon before, icon after). */
export function decorateCtas(main) {
  main.querySelectorAll('.block:not(.cta) > div').forEach((row) => {
    const cells = [...row.children].slice(-6);
    if (cells.length < 6) return;
    const [linkCell, vCell, sCell, tCell, ibCell, iaCell] = cells;

    const [variant, size, target] = [vCell, sCell, tCell].map((c) => c.textContent.trim());
    if (!VARIANT_RE.test(variant) || !SIZES.includes(size) || !TARGETS.includes(target)) return;

    const link = linkCell.querySelector('a[href]');
    if (!link) {
      cells.forEach((c) => c.remove());
      if (!row.children.length) row.remove();
      return;
    }

    const cta = buildCta(link, variant, size, target, ibCell, iaCell);
    [vCell, sCell, tCell, ibCell, iaCell].forEach((c) => c.remove());
    linkCell.replaceChildren(cta);
    row.classList.add('cta-item');
  });
}
