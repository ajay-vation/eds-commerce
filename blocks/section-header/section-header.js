const BLOCK_CLASS = 'section-header';
const VARIANTS = ['left', 'center', 'split'];

const el = (tag, className, ...kids) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (kids.length) node.append(...kids);
  return node;
};

const getVariant = (block) => {
  const classes = Array.from(block.classList).map((c) => c.toLowerCase());
  return VARIANTS.find((v) => classes.includes(v) || classes.includes(`${BLOCK_CLASS}--${v}`)) || 'left';
};

const getCell = (row) => row?.firstElementChild || row || null;

const normalizeHref = (cell) => {
  if (!cell) return '';
  const anchor = cell.querySelector('a[href]');
  const raw = (anchor?.getAttribute('href') || cell.textContent || '').trim();
  if (!raw) return '';
  if (/^(https?:\/\/|mailto:|tel:|\/|#|\.{1,2}\/)/i.test(raw)) return raw;
  return `https://${raw}`;
};

const copyAueAttrs = (source, target) => {
  if (!source?.attributes || !target) return;
  Array.from(source.attributes)
    .filter(({ name }) => name.startsWith('data-aue-'))
    .forEach(({ name, value }) => target.setAttribute(name, value));
};

const isNestedBlockRow = (row) => Boolean(
  row?.matches?.('.section-header, [data-block-name="section-header"]')
  || row?.querySelector?.(':scope > .section-header, :scope > [data-block-name="section-header"]'),
);

export default function decorate(block) {
  if (block.dataset.sectionHeaderDecorated === 'true') return;

  const allChildren = Array.from(block.children);
  if (!allChildren.length) return;

  // Separate field rows from any nested Section Header child components
  const nestedChildren = allChildren.filter(isNestedBlockRow);
  const rows = allChildren.filter((child) => !isNestedBlockRow(child));

  block.classList.add(`${BLOCK_CLASS}--${getVariant(block)}`);

  const [
    eyebrowCell,
    headingCell,
    descriptionCell,
    ctaLabelCell,
    ctaLinkCell,
    ctaVariantCell,
    ctaClassCell,
  ] = rows.map(getCell);

  const customClasses = (ctaClassCell?.textContent || '')
    .split(/\s+/)
    .map((c) => c.trim())
    .filter(Boolean);
  if (customClasses.length) block.classList.add(...customClasses);

  const contentWrap = el('div', `${BLOCK_CLASS}__content`);

  const eyebrowText = eyebrowCell?.textContent?.trim() || '';
  if (eyebrowText) {
    const eyebrow = el('p', `${BLOCK_CLASS}__eyebrow`, eyebrowText);
    copyAueAttrs(eyebrowCell, eyebrow);
    contentWrap.append(eyebrow);
  }

  const headingEl = headingCell?.querySelector('h1, h2, h3, h4, h5, h6');
  const headingText = headingCell?.textContent?.trim() || '';
  if (headingEl) {
    headingEl.classList.add(`${BLOCK_CLASS}__title`);
    copyAueAttrs(headingCell, headingEl);
    contentWrap.append(headingEl);
  } else if (headingText) {
    const title = el('h2', `${BLOCK_CLASS}__title`, headingText);
    copyAueAttrs(headingCell, title);
    contentWrap.append(title);
  }

  if (descriptionCell?.textContent?.trim()) {
    const desc = el('div', `${BLOCK_CLASS}__description`, ...Array.from(descriptionCell.childNodes));
    copyAueAttrs(descriptionCell, desc);
    contentWrap.append(desc);
  }

  const inner = el('div', `${BLOCK_CLASS}__inner`, contentWrap);

  const ctaLabel = ctaLabelCell?.textContent?.trim() || '';
  const ctaHref = normalizeHref(ctaLinkCell);
  const ctaVariant = (ctaVariantCell?.textContent || 'primary').trim() || 'primary';

  if (ctaLabel || ctaHref) {
    const label = ctaLabel || 'Learn more';
    const cta = el('a', `button ${ctaVariant} ${BLOCK_CLASS}__cta`, label);
    cta.href = ctaHref || '#';
    if (/^https?:\/\//i.test(cta.href) && !cta.href.startsWith(window.location.origin)) {
      cta.target = '_blank';
      cta.rel = 'noopener noreferrer';
    }
    copyAueAttrs(ctaLabelCell, cta);
    inner.append(el('div', `${BLOCK_CLASS}__actions`, cta));
  }

  // Preserve nested Section Header nodes so Universal Editor keeps them in the tree
  if (nestedChildren.length) {
    const nestedWrap = el('div', `${BLOCK_CLASS}__children`, ...nestedChildren);
    inner.append(nestedWrap);
  }

  copyAueAttrs(block, inner);
  block.dataset.sectionHeaderDecorated = 'true';
  block.replaceChildren(inner);
}
