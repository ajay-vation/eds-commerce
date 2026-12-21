import { buildCta } from '../../scripts/cta.js';

export default function decorate(block) {
  const rows = [...block.children];
  const [linkRow, variantRow, sizeRow, targetRow] = rows;
  const link = linkRow?.querySelector('a[href]');

  if (!link) return;

  const txt = (row) => row?.textContent.trim() || '';
  const cta = buildCta(link, txt(variantRow), txt(sizeRow), txt(targetRow));
  block.replaceChildren(cta);
}
