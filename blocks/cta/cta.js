import { buildCta } from '../../scripts/cta.js';

function normalizeHref(value) {
  const trimmed = (value || '').trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export default function decorate(block) {
  try {
    const rows = [...block.children];
    const [linkRow, variantRow, sizeRow, targetRow] = rows;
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

    block.replaceChildren(cta);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('CTA decorate failed, keeping authored rows:', err);
  }
}
