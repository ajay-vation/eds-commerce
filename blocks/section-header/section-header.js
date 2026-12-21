import { buildCtaGroup } from '../../scripts/cta.js';

const BLOCK_CLASS = 'section-header';
const VARIANTS = ['left', 'center', 'split'];
const CONTENT_ROWS = 3; // category, title, description

function createEl(tag, className, ...children) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (children.length) el.append(...children);
  return el;
}

function getVariant(block) {
  const classes = Array.from(block.classList).map((c) => c.toLowerCase());
  return VARIANTS.find((v) => classes.includes(v) || classes.includes(`${BLOCK_CLASS}--${v}`)) || 'left';
}

function getCell(row) {
  return row?.firstElementChild || row || null;
}

function hasRichContent(cell) {
  if (!cell) return false;
  return Boolean(cell.textContent?.trim() || cell.querySelector('img, svg, a, picture'));
}

function isCtaItemRow(row) {
  if (!row || row.nodeType !== Node.ELEMENT_NODE) return false;
  const model = row.getAttribute('data-aue-model') || row.dataset?.aueModel;
  if (model === 'cta-item' || model === 'cta') return true;
  if (row.querySelector('[data-aue-model="cta-item"], [data-aue-model="cta"]')) return true;
  return Boolean(row.querySelector('a[href]'));
}

function copyAueAttrs(source, target) {
  if (!source?.attributes || !target) return;
  Array.from(source.attributes)
    .filter(({ name }) => name.startsWith('data-aue-'))
    .forEach(({ name, value }) => target.setAttribute(name, value));
}

export default function decorate(block) {
  if (block.dataset.sectionHeaderDecorated === 'true') return;

  const allRows = Array.from(block.children);
  if (!allRows.length) return;

  const ctaRows = allRows.filter(isCtaItemRow);
  const contentRows = allRows.filter((row) => !ctaRows.includes(row)).slice(0, CONTENT_ROWS);

  const variant = getVariant(block);
  block.classList.add(`${BLOCK_CLASS}--${variant}`);

  const eyebrowCell = getCell(contentRows[0]);
  const headingCell = getCell(contentRows[1]);
  const descriptionCell = getCell(contentRows[2]);

  const eyebrowText = eyebrowCell?.textContent?.trim() || '';
  const headingEl = headingCell?.querySelector('h1, h2, h3, h4, h5, h6') || null;
  const headingText = headingCell?.textContent?.trim() || '';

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

  if (hasRichContent(descriptionCell)) {
    const descNodes = Array.from(descriptionCell.childNodes).filter((node) => {
      if (node.nodeType === Node.TEXT_NODE) return node.textContent.trim().length > 0;
      if (node.tagName === 'P' && !node.textContent.trim() && !node.querySelector('img, svg, a, picture')) {
        return false;
      }
      return true;
    });
    if (descNodes.length) {
      contentWrap.append(createEl('div', `${BLOCK_CLASS}__description`, ...descNodes));
    }
  }

  const inner = createEl('div', `${BLOCK_CLASS}__inner`, contentWrap);

  if (ctaRows.length) {
    const isAuthoring = Boolean(
      block.closest('[data-aue-resource], [data-aue-model]') || document.querySelector('[data-aue-resource]'),
    );
    const ctaGroup = buildCtaGroup(ctaRows, { preserveEmpty: isAuthoring });
    const wrappers = Array.from(ctaGroup.children);
    ctaRows.forEach((row, idx) => {
      if (wrappers[idx]) copyAueAttrs(row, wrappers[idx]);
    });
    if (wrappers.length) {
      inner.append(createEl('div', `${BLOCK_CLASS}__actions`, ctaGroup));
    }
  }

  block.dataset.sectionHeaderDecorated = 'true';
  block.replaceChildren(inner);
}
