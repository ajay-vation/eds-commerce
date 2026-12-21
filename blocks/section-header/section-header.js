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

export default function decorate(block) {
  const allRows = [...block.children];
  if (!allRows.length) return;

  const ctaRows = allRows.filter((r) => r.classList.contains('cta-item'));
  const rows = allRows.filter((r) => !r.classList.contains('cta-item'));

  const variant = getVariant(block);
  block.classList.add(`${BLOCK_CLASS}--${variant}`);

  // 0: Eyebrow | 1: Heading | 2: Description
  const eyebrowCell = getCell(rows[0]);
  const headingCell = getCell(rows[1]);
  const descriptionCell = getCell(rows[2]);

  const eyebrowText = eyebrowCell?.textContent?.trim() || '';
  const headingEl = headingCell?.querySelector('h1, h2, h3, h4, h5, h6') || null;
  const headingText = headingCell?.textContent?.trim() || '';
  const hasDescription = Boolean(descriptionCell?.textContent?.trim());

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

  if (ctaRows.length) {
    // keep each CTA row as its own wrapper, grouped in one actions container
    inner.append(createEl('div', `${BLOCK_CLASS}__actions`, ...ctaRows));
  }

  block.replaceChildren(inner);
}
