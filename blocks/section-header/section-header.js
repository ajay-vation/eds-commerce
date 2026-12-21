const BLOCK_CLASS = 'section-header';
const VARIANTS = ['left', 'center', 'split'];

function createEl(tag, className, ...children) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (children.length) el.append(...children);
  return el;
}

function getVariant(block) {
  const classes = [...block.classList].map((c) => c.toLowerCase());
  return VARIANTS.find((v) => classes.includes(v) || classes.includes(`${BLOCK_CLASS}--${v}`)) || 'left';
}

function getCell(row) {
  return row?.firstElementChild || row || null;
}

function getHref(cell) {
  if (!cell) return '';
  const anchor = cell.querySelector('a[href]');
  if (anchor) return anchor.getAttribute('href')?.trim() || '';
  const raw = cell.textContent?.trim() || '';
  if (!raw) return '';
  if (/^(https?:\/\/|\/|mailto:|tel:|#)/i.test(raw)) return raw;
  if (/^www\./i.test(raw)) return `https://${raw}`;
  return '';
}

export default function decorate(block) {
  const rows = [...block.children];
  if (!rows.length) return;

  const variant = getVariant(block);
  block.classList.add(`${BLOCK_CLASS}--${variant}`);

  // 0: Eyebrow | 1: Heading | 2: Description | 3: CTA Label | 4: CTA Link
  const eyebrowCell = getCell(rows[0]);
  const headingCell = getCell(rows[1]);
  const descriptionCell = getCell(rows[2]);
  const ctaLabelCell = getCell(rows[3]);
  const ctaLinkCell = getCell(rows[4]);

  const eyebrowText = eyebrowCell?.textContent?.trim() || '';
  const headingEl = headingCell?.querySelector('h1, h2, h3, h4, h5, h6') || null;
  const headingText = headingCell?.textContent?.trim() || '';
  const hasDescription = Boolean(descriptionCell?.textContent?.trim());
  const ctaLabel = ctaLabelCell?.textContent?.trim() || '';
  const ctaHref = getHref(ctaLinkCell);

  const contentWrap = createEl('div', `${BLOCK_CLASS}__content`);

  if (eyebrowText) {
    contentWrap.append(createEl('p', `${BLOCK_CLASS}__eyebrow`, eyebrowText));
  }

  if (headingEl) {
    headingEl.classList.add(`${BLOCK_CLASS}__title`);
    contentWrap.append(headingEl);
  } else if (headingText) {
    contentWrap.append(createEl('h2', `${BLOCK_CLASS}__title`, headingText));
  }

  if (hasDescription) {
    contentWrap.append(createEl('div', `${BLOCK_CLASS}__description`, ...descriptionCell.childNodes));
  }

  const inner = createEl('div', `${BLOCK_CLASS}__inner`, contentWrap);

  if (ctaHref || ctaLabel) {
    const label = ctaLabel || 'Learn more';
    const ctaEl = ctaHref
      ? createEl('a', `button primary ${BLOCK_CLASS}__cta`, label)
      : createEl('span', `button primary ${BLOCK_CLASS}__cta`, label);

    if (ctaHref) {
      ctaEl.href = ctaHref;
    }

    inner.append(createEl('div', `${BLOCK_CLASS}__actions`, ctaEl));
  }

  block.replaceChildren(inner);
}
