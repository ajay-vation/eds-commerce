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

function isCardRow(row) {
  const cells = [...row.children];
  // Card rows have at least 5+ authored cells (badge, theme, image/alt, eyebrow, title, desc, stats)
  // whereas container config rows typically have 1-2 cells (label + value).
  return cells.length >= 5 || Boolean(row.querySelector('picture, img'));
}

function decorateContainerRow(row, block) {
  const cells = [...row.children];
  const label = getCellText(cells[0]).toLowerCase();
  const valueCell = cells[1] || cells[0];
  const valueText = getCellText(valueCell);
  const picture = valueCell?.querySelector('picture') || valueCell?.querySelector('img');

  if (label.includes('background') && !picture && valueText) {
    const bgStyle = valueText.toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (bgStyle) block.classList.add(`accelerator-cards--bg-${bgStyle}`);
    row.remove();
    return null;
  }

  if (label === 'bg' || picture) {
    if (picture) {
      picture.classList.add('accelerator-cards__bg-media');
      const bgWrap = createEl('div', 'accelerator-cards__bg', picture);
      block.prepend(bgWrap);
    }
    row.remove();
    return null;
  }

  if (label === 'title' || (!label && valueText && cells.length === 1)) {
    const titleNodes = getCellNodes(valueCell);
    if (titleNodes.length > 0) {
      row.remove();
      return createEl('h2', 'accelerator-cards__heading', ...titleNodes);
    }
  }

  row.remove();
  return null;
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

  // Expected accelerator-card field order:
  // 0: badge | 1: headerTheme | 2: image | 3: imageAlt | 4: eyebrow
  // 5: title | 6: description | 7: stat1Value | 8: stat1Label | 9: stat2Value | 10: stat2Label
  const badgeText = getCellText(cells[0]);
  const themeValue = getCellText(cells[1]).toLowerCase().replace(/[^a-z0-9-]/g, '');
  const picture = cells[2]?.querySelector('picture') || cells[2]?.querySelector('img');
  const altText = getCellText(cells[3]);
  const eyebrowText = getCellText(cells[4]);
  const titleNodes = getCellNodes(cells[5]);
  const descriptionNodes = getCellNodes(cells[6]);

  if (picture && altText) {
    const img = picture.tagName === 'IMG' ? picture : picture.querySelector('img');
    if (img) img.setAttribute('alt', altText);
  }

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
    bodyChildren.push(createEl('h3', 'accelerator-card__title', ...titleNodes));
  }
  if (descriptionNodes.length > 0) {
    bodyChildren.push(createEl('div', 'accelerator-card__description', ...descriptionNodes));
  }

  const stat1 = buildStatItem(cells[7], cells[8]);
  const stat2 = buildStatItem(cells[9], cells[10]);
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

  row.replaceChildren(cardEl);
}

export default function decorate(block) {
  const rows = [...block.children];
  let headingEl = null;
  const gridEl = createEl('div', 'accelerator-cards__grid');

  rows.forEach((row) => {
    if (!isCardRow(row)) {
      const maybeHeading = decorateContainerRow(row, block);
      if (maybeHeading && !headingEl) headingEl = maybeHeading;
      return;
    }

    decorateCardRow(row);
    const card = row.firstElementChild;
    if (card) gridEl.append(card);
  });

  const nextChildren = [];
  if (headingEl) nextChildren.push(headingEl);
  nextChildren.push(gridEl);

  block.replaceChildren(...nextChildren);
}
