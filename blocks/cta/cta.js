import { buildCta } from '../../scripts/cta.js';

function normalizeHref(value) {
  const trimmed = (value || '').trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function getIconElement(row, className) {
  if (!row) return null;

  const existingImg = row.querySelector('img');
  if (existingImg) {
    const img = existingImg.cloneNode(true);
    img.classList.add('icon', className);
    img.alt = img.alt || '';
    img.setAttribute('aria-hidden', 'true');
    return img;
  }

  const link = row.querySelector('a[href]');
  const src = link?.getAttribute('href') || row.textContent?.trim() || '';
  if (!src) return null;

  const img = document.createElement('img');
  img.src = src;
  img.alt = '';
  img.setAttribute('aria-hidden', 'true');
  img.className = `icon ${className}`;
  return img;
}

export default function decorate(block) {
  try {
    const rows = [...block.children];
    const [
      linkRow,
      variantRow,
      sizeRow,
      targetRow,
      iconBeforeRow,
      iconAfterRow,
    ] = rows;
    const txt = (row) => row?.textContent?.trim() || '';

    const existingLink = linkRow?.querySelector('a[href]');
    const rawHref = existingLink?.getAttribute('href') || txt(linkRow);
    const href = normalizeHref(rawHref);

    if (!href) return; // keep editable in Author instead of deleting the block

    const linkSource = existingLink || (() => {
      const a = document.createElement('a');
      a.href = href;
      a.textContent = txt(linkRow) || href;
      return a;
    })();

    const cta = buildCta(
      linkSource,
      txt(variantRow),
      txt(sizeRow),
      txt(targetRow),
    );

    const anchor = cta.matches?.('a.button') ? cta : cta.querySelector('a.button');
    if (anchor) {
      const iconBefore = getIconElement(iconBeforeRow, 'icon-before');
      const iconAfter = getIconElement(iconAfterRow, 'icon-after');

      if (iconBefore) anchor.prepend(iconBefore);
      if (iconAfter) anchor.append(iconAfter);
    }

    block.replaceChildren(cta);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('CTA decorate failed, keeping authored rows:', err);
  }
}
