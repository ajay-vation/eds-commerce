import { buildCta } from '../../scripts/cta.js';

export default function decorate(block) {
  const [linkRow, variantRow, sizeRow, targetRow] = [...block.children];
  const link = linkRow?.querySelector('a[href]');
  if (!link) {
    block.remove();
    return;
  }

  const txt = (row) => row?.textContent.trim();
  block.replaceChildren(buildCta(link, txt(variantRow), txt(sizeRow), txt(targetRow)));
}
