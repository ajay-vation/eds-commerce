const BLOCK_CLASS = 'section-header';
const VARIANTS = ['left', 'center', 'split'];

const el = (tag, className, ...kids) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (kids.length) node.append(...kids);
  return node;
};

const getCell = (rows, index) => {
  const row = rows[index];
  return row?.firstElementChild || row || null;
};

const normalizeHref = (cell) => {
  if (!cell) return '';
  const anchor = cell.querySelector('a[href]');
  const raw = (anchor?.getAttribute('href') || cell.textContent || '').trim();
  if (!raw) return '';
  return /^(https?:\/\/|mailto:|tel:|\/|#|\.{1,2}\/)/i.test(raw) ? raw : `https://${raw}`;
};

export default function decorate(block) {
  const rows = Array.from(block.children);
  if (!rows.length) return;

  const categoryCell = getCell(rows, 0);
  const titleCell = getCell(rows, 1);
  const descriptionCell = getCell(rows, 2);
  const ctaLabelCell = getCell(rows, 3);
  const ctaLinkCell = getCell(rows, 4);
  const variantCell = getCell(rows, 5);
  const customClassCell = getCell(rows, 6);

  const variant = VARIANTS.find((v) => v === (variantCell?.textContent || '').trim().toLowerCase()) || 'left';
  block.classList.remove(...VARIANTS.map((v) => `${BLOCK_CLASS}--${v}`));
  block.classList.add(`${BLOCK_CLASS}--${variant}`);

  const customClasses = (customClassCell?.textContent || '').trim().split(/\s+/).filter(Boolean);
  if (customClasses.length) block.classList.add(...customClasses);

  const content = el('div', `${BLOCK_CLASS}__content`);

  const category = categoryCell?.textContent?.trim();
  if (category) content.append(el('p', `${BLOCK_CLASS}__eyebrow`, category));

  const heading = titleCell?.querySelector('h1, h2, h3, h4, h5, h6');
  const titleText = titleCell?.textContent?.trim();
  if (heading) {
    heading.classList.add(`${BLOCK_CLASS}__title`);
    content.append(heading);
  } else if (titleText) {
    content.append(el('h2', `${BLOCK_CLASS}__title`, titleText));
  }

  if (descriptionCell?.textContent?.trim()) {
    content.append(el('div', `${BLOCK_CLASS}__description`, ...descriptionCell.childNodes));
  }

  const inner = el('div', `${BLOCK_CLASS}__inner`, content);

  const ctaLabel = ctaLabelCell?.textContent?.trim();
  const ctaHref = normalizeHref(ctaLinkCell);
  if (ctaLabel || ctaHref) {
    const cta = el('a', `button primary ${BLOCK_CLASS}__cta`, ctaLabel || 'Learn more');
    cta.href = ctaHref || '#';
    if (/^https?:\/\//i.test(cta.href) && !cta.href.startsWith(window.location.origin)) {
      cta.target = '_blank';
      cta.rel = 'noopener noreferrer';
    }
    inner.append(el('div', `${BLOCK_CLASS}__actions`, cta));
  }

  block.replaceChildren(inner);
}
