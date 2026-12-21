const SIZES = new Set(['sm', 'md', 'lg']);
const TARGETS = new Set(['_self', '_blank']);

function createIconNode(icon, className) {
  if (!icon) return null;

  let src = '';
  if (icon instanceof Element) {
    const img = icon.tagName === 'IMG' ? icon.cloneNode(true) : icon.querySelector('img')?.cloneNode(true);
    if (img) {
      img.classList.add('icon', className);
      img.alt = img.alt || '';
      img.setAttribute('aria-hidden', 'true');
      return img;
    }
    src = icon.getAttribute('href') || icon.textContent?.trim() || '';
  } else {
    src = String(icon).trim();
  }

  if (!src) return null;

  const img = document.createElement('img');
  img.src = src;
  img.alt = '';
  img.setAttribute('aria-hidden', 'true');
  img.className = `icon ${className}`;
  return img;
}

/**
 * Builds <a class="button ..."> (optionally wrapped in <div class="button-wrapper">).
 */
export function buildCta(
  link,
  variant = '',
  size = '',
  target = '',
  { wrap = false, iconBefore = null, iconAfter = null } = {},
) {
  const href = link?.getAttribute?.('href') || link?.href || '#';
  const text = (link?.textContent || '').trim() || href;
  const title = (link?.getAttribute?.('title') || link?.title || text).trim();

  const a = document.createElement('a');
  a.href = href;
  a.title = title;

  const normalizedVariant = String(variant || '').trim().replace(/\s+/g, ' ');
  const normalizedSize = SIZES.has(String(size || '').trim()) ? String(size).trim() : '';

  const classes = ['button'];
  if (normalizedVariant) classes.push(...normalizedVariant.split(' '));
  if (normalizedSize) classes.push(normalizedSize);
  a.className = [...new Set(classes.filter(Boolean))].join(' ');

  const beforeNode = createIconNode(iconBefore, 'icon-before');
  const afterNode = createIconNode(iconAfter, 'icon-after');

  if (beforeNode) a.append(beforeNode);
  a.append(document.createTextNode(text));
  if (afterNode) a.append(afterNode);

  if (TARGETS.has(target)) {
    a.target = target;
    if (target === '_blank') {
      a.rel = 'noopener noreferrer';
    }
  }

  if (!wrap) return a;

  const wrapper = document.createElement('div');
  wrapper.className = 'button-wrapper';
  wrapper.append(a);
  return wrapper;
}

/**
 * Nested items: supports trailing [link, variant, size, target]
 * or [link, variant, size, target, iconBefore, iconAfter] when target matches.
 */
export function decorateCtas(main) {
  if (!main) return;

  main.querySelectorAll('.block:not(.cta) > div').forEach((row) => {
    const cells = [...row.children];
    if (cells.length < 4) return;

    const hasTrailingIcons = cells.length >= 6
      && TARGETS.has(cells[cells.length - 3]?.textContent.trim());

    const slice = hasTrailingIcons ? cells.slice(-6) : cells.slice(-4);
    const linkCell = slice[0];
    const vCell = slice[1];
    const sCell = slice[2];
    const tCell = slice[3];
    const beforeCell = hasTrailingIcons ? slice[4] : null;
    const afterCell = hasTrailingIcons ? slice[5] : null;

    const link = linkCell?.querySelector('a[href]');
    if (!link) return;

    const variant = vCell.textContent.trim();
    const size = sCell.textContent.trim();
    const target = tCell.textContent.trim();

    if (!TARGETS.has(target)) return;
    if (size && !SIZES.has(size)) return;

    const iconBefore = beforeCell?.querySelector('img, a[href]') || beforeCell?.textContent.trim() || null;
    const iconAfter = afterCell?.querySelector('img, a[href]') || afterCell?.textContent.trim() || null;

    [vCell, sCell, tCell, beforeCell, afterCell].filter(Boolean).forEach((c) => c.remove());

    linkCell.replaceChildren(
      buildCta(link, variant, size, target, { iconBefore, iconAfter }),
    );
  });
}
