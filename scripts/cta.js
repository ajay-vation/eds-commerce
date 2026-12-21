const SIZES = ['sm', 'md', 'lg'];
const TARGETS = ['_self', '_blank'];
const VARIANTS = [
  'primary-filled', 'primary-outline',
  'secondary-filled', 'secondary-outline',
  'accent-filled', 'accent-outline',
  'ghost', 'text-link', 'inverse', 'danger',
];

const pick = (value, list, fallback) => (list.includes(value) ? value : fallback);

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

/** One CTA child row: cells are link, variant, size, target, icon before, icon after. */
export function buildCtaFromRow(row) {
  const [linkCell, vCell, sCell, tCell, ibCell, iaCell] = [...row.children];
  const link = linkCell?.querySelector('a[href]');
  if (!link) return null;
  return buildCta(
    link,
    pick(vCell?.textContent.trim(), VARIANTS, 'accent-filled'),
    pick(sCell?.textContent.trim(), SIZES, 'md'),
    pick(tCell?.textContent.trim(), TARGETS, '_self'),
    ibCell,
    iaCell,
  );
}

/** Builds one container holding a button for each CTA child row. */
export function buildCtaGroup(rows) {
  const group = document.createElement('div');
  group.className = 'cta-group';
  rows.map(buildCtaFromRow).filter(Boolean).forEach((p) => group.append(p));
  return group;
}
