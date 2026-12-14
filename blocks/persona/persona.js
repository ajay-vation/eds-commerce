const BLOCK_CLASS = 'persona';
const STALE_NAME = 'srinija-nandivada';

function getCodeBasePath() {
  return window.hlx?.codeBasePath || '';
}

function ensureStylesheet() {
  const href = `${getCodeBasePath()}/blocks/${BLOCK_CLASS}/${BLOCK_CLASS}.css`;
  const existing = [...document.querySelectorAll('link[rel="stylesheet"]')].find(
    (link) => (link.getAttribute('href') || '').includes(`/blocks/${BLOCK_CLASS}/${BLOCK_CLASS}.css`),
  );

  if (existing) return Promise.resolve();

  return new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.onload = () => resolve();
    link.onerror = () => resolve();
    document.head.append(link);
  });
}

function normalizeBlockIdentity(block) {
  const currentName = block.dataset.blockName;
  if (currentName && currentName !== BLOCK_CLASS) {
    block.dataset.blockName = BLOCK_CLASS;
  }

  block.classList.remove(STALE_NAME);
  block.classList.add(BLOCK_CLASS);

  const wrapper = block.parentElement;
  if (wrapper && wrapper.classList.contains(`${STALE_NAME}-wrapper`)) {
    wrapper.classList.remove(`${STALE_NAME}-wrapper`);
    wrapper.classList.add(`${BLOCK_CLASS}-wrapper`);
  }
}

function getElementText(el) {
  return el?.textContent?.trim() || '';
}

function extractBioAndAction(el) {
  if (!el) return { bioHtml: '', actionLink: null };

  const source = el.querySelector('.richtext') || el;
  const clone = source.cloneNode(true);
  const anchors = [...clone.querySelectorAll('a[href]')];
  const trailingLink = anchors.length ? anchors[anchors.length - 1] : null;

  let actionLink = null;
  if (trailingLink) {
    const href = trailingLink.getAttribute('href')?.trim();
    const label = trailingLink.textContent?.trim();
    if (href && href !== '#' && !/\/default\/?$/i.test(href)) {
      actionLink = {
        href,
        label: label || href,
      };
      const parentP = trailingLink.closest('p');
      if (parentP && parentP.textContent?.trim() === trailingLink.textContent?.trim()) {
        parentP.remove();
      } else {
        trailingLink.remove();
      }
    }
  }

  return {
    bioHtml: clone.innerHTML?.trim() || '',
    actionLink,
  };
}

function findRowByProp(rows, propNames, fallbackIndex) {
  const names = Array.isArray(propNames) ? propNames : [propNames];

  const matched = names.reduce((found, name) => {
    if (found) return found;
    return rows.find(
      (row) => row.getAttribute('data-aue-prop') === name
        || Boolean(row.querySelector(`[data-aue-prop="${name}"]`)),
    ) || null;
  }, null);

  if (matched) return matched;

  const fallback = rows[fallbackIndex] || null;
  if (!fallback) return null;

  const explicitProp = fallback.getAttribute('data-aue-prop');
  if (explicitProp && !names.includes(explicitProp)) return null;

  return fallback;
}

function resolveFieldCell(row, propNames) {
  if (!row) return null;
  const names = Array.isArray(propNames) ? propNames : [propNames];

  const propTarget = names.reduce((found, name) => {
    if (found) return found;
    if (row.getAttribute('data-aue-prop') === name) {
      return row.querySelector('div, p, picture, img') || row;
    }
    return row.querySelector(`[data-aue-prop="${name}"]`) || null;
  }, null);

  if (propTarget) return propTarget;

  return [...row.children].find(
    (c) => !c.classList.contains(`${BLOCK_CLASS}__inner`)
      && !c.classList.contains(`${BLOCK_CLASS}__media`)
      && !c.classList.contains(`${BLOCK_CLASS}__content`),
  ) || row.firstElementChild || row;
}

function parseTags(raw) {
  return (raw || '')
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
}

export default async function decorate(block) {
  normalizeBlockIdentity(block);
  await ensureStylesheet();

  const existingInner = block.querySelector(`:scope > .${BLOCK_CLASS}__inner`);
  const sourceRows = existingInner
    ? [...existingInner.querySelectorAll(`:scope > .${BLOCK_CLASS}__sources > [data-persona-source-row="true"]`)]
    : [...block.children].filter((child) => !child.classList.contains(`${BLOCK_CLASS}__inner`));

  const inner = document.createElement('div');
  inner.className = `${BLOCK_CLASS}__inner`;

  if (!sourceRows.length) {
    block.replaceChildren(inner);
    return;
  }

  const fieldEntries = sourceRows.map((row) => {
    row.setAttribute('data-persona-source-row', 'true');
    const cells = [...row.children].filter(
      (c) => !c.classList.contains(`${BLOCK_CLASS}__cell-body`),
    );
    return { row, cells };
  });

  const rowsOnly = fieldEntries.map((entry) => entry.row);

  const eyebrowRow = findRowByProp(rowsOnly, ['eyebrow'], 0);
  const nameRow = findRowByProp(rowsOnly, ['name'], 1);
  const bioRow = findRowByProp(rowsOnly, ['bio'], 2);
  const imageRow = findRowByProp(rowsOnly, ['image'], 3);
  const championTitleRow = findRowByProp(rowsOnly, ['championTitle'], 4);
  const classOfRow = findRowByProp(rowsOnly, ['classOf'], 5);
  const championDescRow = findRowByProp(rowsOnly, ['championDescription'], 6);
  const tagsRow = findRowByProp(rowsOnly, ['tags'], 7);
  const customClassesRow = findRowByProp(rowsOnly, ['classes_custom', 'customClasses'], 8);

  const eyebrowCell = resolveFieldCell(eyebrowRow, ['eyebrow']);
  const nameCell = resolveFieldCell(nameRow, ['name']);
  const bioCell = resolveFieldCell(bioRow, ['bio']);
  const imageCell = resolveFieldCell(imageRow, ['image']);
  const championTitleCell = resolveFieldCell(championTitleRow, ['championTitle']);
  const classOfCell = resolveFieldCell(classOfRow, ['classOf']);
  const championDescCell = resolveFieldCell(championDescRow, ['championDescription']);
  const tagsCell = resolveFieldCell(tagsRow, ['tags']);
  const customClassesCell = resolveFieldCell(customClassesRow, ['classes_custom', 'customClasses']);

  const customClasses = getElementText(customClassesCell);
  if (customClasses && /^[a-zA-Z0-9_-]+(\s+[a-zA-Z0-9_-]+)*$/.test(customClasses)) {
    customClasses.split(/\s+/).forEach((cls) => block.classList.add(cls));
  }

  const eyebrow = getElementText(eyebrowCell);
  const name = getElementText(nameCell);
  const { bioHtml, actionLink } = extractBioAndAction(bioCell);
  const mediaEl = imageCell?.querySelector('picture, img')
    || (imageCell?.matches?.('picture, img') ? imageCell : null);
  const championTitle = getElementText(championTitleCell);
  const classOf = getElementText(classOfCell);
  const championDescription = getElementText(championDescCell);
  const tags = parseTags(getElementText(tagsCell));

  fieldEntries.forEach(({ row, cells }) => {
    row.classList.add(`${BLOCK_CLASS}__source-row`, `${BLOCK_CLASS}__source-row--hidden`);
    cells.forEach((cell) => {
      cell.classList.add(`${BLOCK_CLASS}__cell`, `${BLOCK_CLASS}__cell--hidden`);
      cell.style.display = 'none';
    });
  });

  // Left Column: Portrait + Class Of Badge
  const mediaWrap = document.createElement('div');
  mediaWrap.className = `${BLOCK_CLASS}__media`;

  if (mediaEl) {
    const clonedMedia = mediaEl.cloneNode(true);
    const img = clonedMedia.tagName === 'IMG' ? clonedMedia : clonedMedia.querySelector('img');
    if (img && name && !img.alt) img.alt = name;
    mediaWrap.append(clonedMedia);
  }

  if (classOf) {
    const classBadge = document.createElement('span');
    classBadge.className = `${BLOCK_CLASS}__class-badge`;
    classBadge.textContent = classOf;
    mediaWrap.append(classBadge);
  }

  inner.append(mediaWrap);

  // Right Column: Header Row + Name + Summary/Bio + Footer Bar
  const content = document.createElement('div');
  content.className = `${BLOCK_CLASS}__content`;

  if (eyebrow || championTitle) {
    const topBar = document.createElement('div');
    topBar.className = `${BLOCK_CLASS}__top-bar`;

    if (eyebrow) {
      const eyebrowWrap = document.createElement('div');
      eyebrowWrap.className = `${BLOCK_CLASS}__eyebrow-wrap`;

      const rule = document.createElement('span');
      rule.className = `${BLOCK_CLASS}__eyebrow-rule`;
      rule.setAttribute('aria-hidden', 'true');

      const eyebrowEl = document.createElement('p');
      eyebrowEl.className = `${BLOCK_CLASS}__eyebrow`;
      eyebrowEl.textContent = eyebrow;

      eyebrowWrap.append(rule, eyebrowEl);
      topBar.append(eyebrowWrap);
    }

    if (championTitle) {
      const badgeEl = document.createElement('span');
      badgeEl.className = `${BLOCK_CLASS}__champion-badge`;
      badgeEl.textContent = championTitle;
      topBar.append(badgeEl);
    }

    content.append(topBar);
  }

  if (name) {
    const nameEl = document.createElement('h2');
    nameEl.className = `${BLOCK_CLASS}__name`;
    nameEl.append(document.createTextNode(name));

    const dot = document.createElement('span');
    dot.className = `${BLOCK_CLASS}__name-dot`;
    dot.setAttribute('aria-hidden', 'true');
    dot.textContent = '.';
    nameEl.append(dot);

    content.append(nameEl);
  }

  const summaryText = championDescription || '';
  if (summaryText || bioHtml) {
    const bodyWrap = document.createElement('div');
    bodyWrap.className = `${BLOCK_CLASS}__body`;

    if (summaryText) {
      const summaryEl = document.createElement('p');
      summaryEl.className = `${BLOCK_CLASS}__summary`;
      summaryEl.textContent = summaryText;
      bodyWrap.append(summaryEl);
    }

    if (bioHtml && bioHtml.replace(/<[^>]+>/g, '').trim() !== summaryText) {
      const bioEl = document.createElement('div');
      bioEl.className = `${BLOCK_CLASS}__bio`;
      bioEl.innerHTML = bioHtml;
      bodyWrap.append(bioEl);
    }

    content.append(bodyWrap);
  }

  if (tags.length || actionLink) {
    const footer = document.createElement('div');
    footer.className = `${BLOCK_CLASS}__footer`;

    if (tags.length) {
      const tagsList = document.createElement('ul');
      tagsList.className = `${BLOCK_CLASS}__tags`;
      const tagNodes = tags.map((tagText) => {
        const li = document.createElement('li');
        li.className = `${BLOCK_CLASS}__tag`;
        li.textContent = tagText;
        return li;
      });
      tagsList.append(...tagNodes);
      footer.append(tagsList);
    }

    if (actionLink) {
      const cta = document.createElement('a');
      cta.href = actionLink.href;
      cta.className = `${BLOCK_CLASS}__cta`;

      const labelSpan = document.createElement('span');
      labelSpan.className = `${BLOCK_CLASS}__cta-label`;
      labelSpan.textContent = actionLink.label;

      const iconCircle = document.createElement('span');
      iconCircle.className = `${BLOCK_CLASS}__cta-icon`;
      iconCircle.setAttribute('aria-hidden', 'true');
      iconCircle.textContent = '↗';

      cta.append(labelSpan, iconCircle);
      footer.append(cta);
    }

    content.append(footer);
  }

  inner.append(content);

  const sources = document.createElement('div');
  sources.className = `${BLOCK_CLASS}__sources`;
  sources.style.display = 'none';
  const sourceNodes = sourceRows.map((row) => row);
  sources.append(...sourceNodes);
  inner.append(sources);

  block.replaceChildren(inner);
}
