import { buildCta, normalizeHref } from '../../scripts/cta.js';

function copyAueAttrs(source, target) {
  if (!source?.attributes || !target) return;
  Array.from(source.attributes)
    .filter(({ name }) => name.startsWith('data-aue-'))
    .forEach(({ name, value }) => target.setAttribute(name, value));
}

export default function decorate(block) {
  try {
    if (block.dataset.ctaDecorated === 'true' || block.querySelector('.button-wrapper > a.button')) {
      return;
    }

    const rows = Array.from(block.children);
    if (!rows.length) return;

    const [linkRow, variantRow, sizeRow, targetRow, iconBeforeRow, iconAfterRow] = rows;
    const txt = (row) => (row?.textContent || '').trim();

    const existingLink = linkRow?.querySelector('a[href]');
    const rawHref = existingLink?.getAttribute('href') || txt(linkRow);
    const href = normalizeHref(rawHref);
    if (!href) return;

    const linkText = (existingLink?.textContent || txt(linkRow) || href).trim();
    const linkTitle = (existingLink?.getAttribute('title') || linkText).trim();

    const normalizedLink = document.createElement('a');
    normalizedLink.href = href;
    normalizedLink.textContent = linkText;
    normalizedLink.title = linkTitle;

    const buttonWrapper = buildCta(
      normalizedLink,
      txt(variantRow),
      txt(sizeRow),
      txt(targetRow),
      iconBeforeRow,
      iconAfterRow,
    );

    copyAueAttrs(block, buttonWrapper);
    buttonWrapper.dataset.ctaDecorated = 'true';
    block.dataset.ctaDecorated = 'true';
    block.replaceChildren(buttonWrapper);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('CTA decorate failed, keeping authored rows:', err);
  }
}
