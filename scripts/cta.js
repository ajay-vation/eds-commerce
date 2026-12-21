const SIZES = ['sm', 'md', 'lg'];
const TARGETS = ['_self', '_blank'];
const VARIANTS = [
  'primary-filled', 'primary-outline',
  'secondary-filled', 'secondary-outline',
  'accent-filled', 'accent-outline',
  'ghost', 'text-link', 'inverse', 'danger',
];

const pick = (value, list, fallback) => (list.includes(value) ? value : fallback);

export function normalizeHref(value) {
  const trimmed = (value || '').trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|mailto:|tel:|\/|#|\.{1,2}\/)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function isUrlOrPath(value) {
  return /^(https?:\/\/|\/|\.{1,2}\/|data:image\/)/i.test((value || '').trim());
}

function copyAueAttrs(source, target) {
  if (!source?.attributes || !target) return;
  Array.from(source.attributes)
    .filter(({ name }) => name.startsWith('data-aue-'))
    .forEach(({ name, value }) => target.setAttribute(name, value));
}

export function getIconElement(cell, className) {
  if (!cell) return null;

  if (cell instanceof Element) {
    const existingSvg = cell.tagName === 'SVG' ? cell : cell.querySelector('svg');
    if (existingSvg) {
      const svg = existingSvg.cloneNode(true);
      svg.classList.add('icon', className);
      svg.setAttribute('aria-hidden', 'true');
      return svg;
    }

    const existingImg = cell.tagName === 'IMG' ? cell : cell.querySelector('img');
    if (existingImg) {
      const img = existingImg.cloneNode(true);
      img.classList.add('icon', className);
      img.alt = img.alt || '';
      img.setAttribute('aria-hidden', 'true');
      return img;
    }
  }

  const link = cell?.querySelector?.('a[href]');
  const candidate = (link?.getAttribute('href') || cell?.textContent || '').trim();
  if (!isUrlOrPath(candidate)) return null;

  const img = document.createElement('img');
  img.src = normalizeHref(candidate);
  img.alt = '';
  img.setAttribute('aria-hidden', 'true');
  img.className = `icon ${className}`;
  return img;
}

export function buildCta(link, variant, size, target, iconBeforeCell, iconAfterCell) {
  const rawHref = link?.getAttribute?.('href') || link?.href || '';
  const href = normalizeHref(rawHref) || '#';
  const text = (link?.textContent || '').trim() || href;
  const title = (link?.getAttribute?.('title') || link?.title || text).trim();

  const safeVariant = pick((variant || '').trim(), VARIANTS, 'accent-filled');
  const safeSize = pick((size || '').trim(), SIZES, 'md');
  const safeTarget = pick((target || '').trim(), TARGETS, '_self');

  const a = document.createElement('a');
  a.href = href;
  a.textContent = text;
  a.title = title;
  a.className = `button ${safeVariant} ${safeSize}`;

  if (safeTarget === '_blank') {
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
export function buildCtaFromRow(row, { preserveEmpty = false } = {}) {
  if (!row) return null;

  const existingWrapper = row.querySelector('.button-wrapper');
  if (existingWrapper && row.dataset.ctaDecorated === 'true') {
    const clone = existingWrapper.cloneNode(true);
    copyAueAttrs(row, clone);
    return clone;
  }

  const [linkCell, vCell, sCell, tCell, ibCell, iaCell] = [...row.children];
  const link = linkCell?.querySelector('a[href]');

  if (!link) {
    if (!preserveEmpty) return null;
    const placeholder = document.createElement('p');
    placeholder.className = 'button-wrapper button-wrapper--empty';
    copyAueAttrs(row, placeholder);
    return placeholder;
  }

  const wrapper = buildCta(
    link,
    vCell?.textContent?.trim(),
    sCell?.textContent?.trim(),
    tCell?.textContent?.trim(),
    ibCell,
    iaCell,
  );
  copyAueAttrs(row, wrapper);
  return wrapper;
}

/** Builds one container holding a button for each CTA child row. */
export function buildCtaGroup(rows, options = {}) {
  const group = document.createElement('div');
  group.className = 'cta-group';
  [...(rows || [])]
    .map((row) => buildCtaFromRow(row, options))
    .filter(Boolean)
    .forEach((p) => group.append(p));
  return group;
}
