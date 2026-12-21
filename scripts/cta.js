const SIZES = ['sm', 'md', 'lg'];
const TARGETS = ['_self', '_blank'];
const VARIANT_RE = /^((primary|secondary|accent)-(filled|outline)|ghost|text-link|inverse|danger)$/;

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
  a.className = `button ${variant || 'accent-filled'} ${size || 'md'}`;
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

/** Blocks/items with CTA fields: find the variant cell, the link cell is the one before it. */
export function decorateCtas(main) {
  main.querySelectorAll('.block:not(.cta) > div').forEach((row) => {
    const all = [...row.children];
    const vIdx = all.findIndex((c) => VARIANT_RE.test(c.textContent.trim()));
    if (vIdx < 1) return;

    const [linkCell, vCell, sCell, tCell, ibCell, iaCell] = all.slice(vIdx - 1, vIdx + 5);
    const variant = vCell.textContent.trim();
    const size = sCell?.textContent.trim();
    const target = tCell?.textContent.trim();
    if (!SIZES.includes(size) || !TARGETS.includes(target)) return;

    const consumed = [vCell, sCell, tCell, ibCell, iaCell].filter(Boolean);
    const link = linkCell.querySelector('a[href]');
    if (!link) {
      linkCell.remove();
      consumed.forEach((c) => c.remove());
      return;
    }

    const cta = buildCta(link, variant, size, target, ibCell, iaCell);
    consumed.forEach((c) => c.remove());
    linkCell.replaceChildren(cta);
    linkCell.classList.add('cta-item');
  });
}
