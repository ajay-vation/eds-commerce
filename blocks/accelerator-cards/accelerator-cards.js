import { moveInstrumentation } from '../../scripts/scripts.js';

function createEl(tag, className, ...children) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (children.length) el.append(...children);
  return el;
}

function getCellText(cell) {
  return cell ? cell.textContent.trim() : '';
}

function getCellNodes(cell) {
  if (!cell) return [];
  return [...cell.childNodes].filter((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent.trim().length > 0;
    }
    if (node.nodeType === Node.ELEMENT_NODE) {
      const text = node.textContent.trim();
      const hasMedia = node.querySelector('picture, img, svg, video');
      return text.length > 0 || Boolean(hasMedia);
    }
    return false;
  });
}

function buildStatItem(valueCell, labelCell) {
  const valueNodes = getCellNodes(valueCell);
  const labelNodes = getCellNodes(labelCell);
  if (valueNodes.length === 0 && labelNodes.length === 0) return null;

  const children = [];
  if (valueNodes.length > 0) {
    children.push(createEl('div', 'accelerator-card__stat-value', ...valueNodes));
  }
  if (labelNodes.length > 0) {
    children.push(createEl('div', 'accelerator-card__stat-label', ...labelNodes));
  }

  return createEl('div', 'accelerator-card__stat', ...children);
}

function decorateCardRow(row) {
  const cells = [...row.children];

  // In EDS xwalk, image + imageAlt collapse into 1 <picture> cell:
  // 0: badge | 1: headerTheme | 2: image (<picture>) | 3: eyebrow
  // 4: title | 5: description | 6: stat1Value | 7: stat1Label | 8: stat2Value | 9: stat2Label
  const badgeText = getCellText(cells[0]);
  const themeValue = getCellText(cells[1]).toLowerCase().replace(/[^a-z0-9-]/g, '');
  const picture = cells[2]?.querySelector('picture') || cells[2]?.querySelector('img');
  const eyebrowText = getCellText(cells[3]);
  const titleNodes = getCellNodes(cells[4]);
  const descriptionNodes = getCellNodes(cells[5]);

  // 1. Tinted media header + floating pill badge
  const headerChildren = [];
  if (badgeText) {
    headerChildren.push(createEl('span', 'accelerator-card__badge', badgeText));
  }
  if (picture) {
    headerChildren.push(createEl('div', 'accelerator-card__media', picture));
  }
  const headerClass = themeValue
    ? `accelerator-card__header accelerator-card__header--${themeValue}`
    : 'accelerator-card__header';
  const headerEl = createEl('div', headerClass, ...headerChildren);

  // 2. Card body: eyebrow, title, description, divider, and 2-stat row
  const bodyChildren = [];
  if (eyebrowText) {
    bodyChildren.push(createEl('p', 'accelerator-card__eyebrow', eyebrowText));
  }
  if (titleNodes.length > 0) {
    bodyChildren.push(createEl('div', 'accelerator-card__title', ...titleNodes));
  }
  if (descriptionNodes.length > 0) {
    bodyChildren.push(createEl('div', 'accelerator-card__description', ...descriptionNodes));
  }

  const stat1 = buildStatItem(cells[6], cells[7]);
  const stat2 = buildStatItem(cells[8], cells[9]);
  if (stat1 || stat2) {
    bodyChildren.push(createEl('hr', 'accelerator-card__divider'));
    const statsChildren = [stat1, stat2].filter(Boolean);
    bodyChildren.push(createEl('div', 'accelerator-card__stats', ...statsChildren));
  }

  const bodyEl = createEl('div', 'accelerator-card__body', ...bodyChildren);

  const cardEl = createEl('article', 'accelerator-card', headerEl, bodyEl);
  if (themeValue) {
    cardEl.classList.add(`accelerator-card--${themeValue}`);
  }

  // Preserve Universal Editor instrumentation so child cards remain selectable/editable
  moveInstrumentation(row, cardEl);
  return cardEl;
}

export default function decorate(block) {
  const rows = [...block.children];
  const bgStyles = new Set(['transparent', 'light', 'dark', 'gradient', 'bg']);
  let headingEl = null;
  const gridEl = createEl('div', 'accelerator-cards__grid');

  rows.forEach((row) => {
    const isItem = row.dataset.aueModel === 'accelerator-card' || row.children.length > 2;

    if (!isItem) {
      // Container-level row from accelerator-cards model (title, bg, background)
      const cell = row.firstElementChild;
      const text = getCellText(cell);
      const picture = cell?.querySelector('picture, img');

      if (picture) {
        picture.classList.add('accelerator-cards__bg-media');
        block.prepend(createEl('div', 'accelerator-cards__bg', picture));
      } else if (bgStyles.has(text.toLowerCase())) {
        block.classList.add(`accelerator-cards--bg-${text.toLowerCase()}`);
      } else if (text && !headingEl) {
        headingEl = createEl('h2', 'accelerator-cards__heading', ...getCellNodes(cell));
      }
      return;
    }

    const cardEl = decorateCardRow(row);
    gridEl.append(cardEl);
  });

  const nextChildren = [];
  if (headingEl) nextChildren.push(headingEl);
  nextChildren.push(gridEl);

  block.replaceChildren(...nextChildren);
}
