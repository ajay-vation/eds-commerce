import { buildCta } from '../../scripts/cta.js';

function normalizeHref(value) {
  const trimmed = (value || '').trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export default function decorate(block) {
  try {
    const [linkRow, variantRow, sizeRow, targetRow, iconBeforeRow, iconAfterRow] = [...block.children];
    const txt = (row) => row?.textContent?.trim() || '';

    const existingLink = linkRow?.querySelector('a[href]');
    const href = normalizeHref(existingLink?.getAttribute('href') || txt(linkRow));
    if (!href) return;

    const linkSource = existingLink || (() => {
      const a = document.createElement('a');
      a.href = href;
      a.textContent = txt(linkRow) || href;
      return a;
    })();

    block.replaceChildren(
      buildCta(linkSource, txt(variantRow), txt(sizeRow), txt(targetRow), iconBeforeRow, iconAfterRow),
    );
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('CTA decorate failed, keeping authored rows:', err);
  }
}
