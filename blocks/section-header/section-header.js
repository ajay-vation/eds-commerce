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

export default function decorate(block) {
  if (block.dataset.sectionHeaderDecorated === 'true') return;

  const rows = Array.from(block.children);
  if (!rows.length) return;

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
    contentWrap.append(el('p', `${BLOCK_CLASS}__eyebrow`, eyebrowText));
  }

  const headingEl = headingCell?.querySelector('h1, h2, h3, h4, h5, h6');
  const headingText = headingCell?.textContent?.trim() || '';
  if (headingEl) {
    headingEl.classList.add(`${BLOCK_CLASS}__title`);
    contentWrap.append(headingEl);
  } else if (headingText) {
    contentWrap.append(el('h2', `${BLOCK_CLASS}__title`, headingText));
  }

  if (descriptionCell?.textContent?.trim()) {
    contentWrap.append(el('div', `${BLOCK_CLASS}__description`, ...Array.from(descriptionCell.childNodes)));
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
    inner.append(el('div', `${BLOCK_CLASS}__actions`, cta));
  }

  copyAueAttrs(block, inner);
  block.dataset.sectionHeaderDecorated = 'true';
  block.replaceChildren(inner);
}
