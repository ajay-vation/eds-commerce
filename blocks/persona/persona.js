const BLOCK_CLASS = 'persona';

function getCodeBasePath() {
  return window.hlx?.codeBasePath || '';
}

function ensureStylesheet() {
  const href = `${getCodeBasePath()}/blocks/${BLOCK_CLASS}/${BLOCK_CLASS}.css`;
  const existing = [
    ...document.querySelectorAll('link[rel="stylesheet"]'),
  ].find((link) => (link.getAttribute('href') || '').includes(
    `/blocks/${BLOCK_CLASS}/${BLOCK_CLASS}.css`,
  ));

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
  // Set Universal Editor tree label
  block.setAttribute('data-aue-label', 'Persona');

  // EDS sets dataset.blockName from the block table's header cell,
  // so read it before overwriting it
  const originalName = block.dataset.blockName;

  block.dataset.blockName = BLOCK_CLASS;

  const wrapper = block.parentElement;

  if (originalName && originalName !== BLOCK_CLASS) {
    block.classList.remove(originalName);
    wrapper?.classList.remove(`${originalName}-wrapper`);
  }

  block.classList.add(BLOCK_CLASS);
  wrapper?.classList.add(`${BLOCK_CLASS}-wrapper`);
}

function getElementText(el) {
  return el?.textContent?.trim() || '';
}

function getRichHtml(el) {
  if (!el) return '';
  const rich = el.querySelector('.richtext, div, p') || el;
  return rich.innerHTML?.trim() || '';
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
    ? [
      ...existingInner.querySelectorAll(
        `:scope > .${BLOCK_CLASS}__sources > [data-persona-source-row="true"]`,
      ),
    ]
    : [...block.children].filter(
      (child) => !child.classList.contains(`${BLOCK_CLASS}__inner`),
    );

  const inner = document.createElement('div');
  inner.className = `${BLOCK_CLASS}__inner`;

  if (!sourceRows.length) {
    block.replaceChildren(inner);
    return;
  }

  const fieldEntries = [];

  sourceRows.forEach((row) => {
    row.setAttribute('data-persona-source-row', 'true');
    const cells = [...row.children].filter(
      (c) => !c.classList.contains(`${BLOCK_CLASS}__cell-body`),
    );
    fieldEntries.push({ row, cells });
  });

  // Model order:
  // 0: eyebrow
  // 1: name
  // 2: bio
  // 3: image
  // 4: championTitle
  // 5: classOf
  // 6: championDescription
  // 7: tags
  // 8: classes_custom
  const rowsOnly = fieldEntries.map((entry) => entry.row);

  const eyebrowRow = findRowByProp(rowsOnly, ['eyebrow'], 0);
  const nameRow = findRowByProp(rowsOnly, ['name'], 1);
  const bioRow = findRowByProp(rowsOnly, ['bio'], 2);
  const imageRow = findRowByProp(rowsOnly, ['image'], 3);
  const championTitleRow = findRowByProp(rowsOnly, ['championTitle'], 4);
  const classOfRow = findRowByProp(rowsOnly, ['classOf'], 5);
  const championDescRow = findRowByProp(rowsOnly, ['championDescription'], 6);
  const tagsRow = findRowByProp(rowsOnly, ['tags'], 7);
  const customClassesRow = findRowByProp(
    rowsOnly,
    ['classes_custom', 'customClasses'],
    8,
  );

  const eyebrowCell = resolveFieldCell(eyebrowRow, ['eyebrow']);
  const nameCell = resolveFieldCell(nameRow, ['name']);
  const bioCell = resolveFieldCell(bioRow, ['bio']);
  const imageCell = resolveFieldCell(imageRow, ['image']);
  const championTitleCell = resolveFieldCell(championTitleRow, [
    'championTitle',
  ]);
  const classOfCell = resolveFieldCell(classOfRow, ['classOf']);
  const championDescCell = resolveFieldCell(championDescRow, [
    'championDescription',
  ]);
  const tagsCell = resolveFieldCell(tagsRow, ['tags']);
  const customClassesCell = resolveFieldCell(customClassesRow, [
    'classes_custom',
    'customClasses',
  ]);

  const customClasses = getElementText(customClassesCell);
  if (
    customClasses
    && /^[a-zA-Z0-9_-]+(\s+[a-zA-Z0-9_-]+)*$/.test(customClasses)
  ) {
    customClasses.split(/\s+/).forEach((cls) => block.classList.add(cls));
  }

  const eyebrow = getElementText(eyebrowCell);
  const name = getElementText(nameCell);
  const bioHtml = getRichHtml(bioCell);
  const mediaEl = imageCell?.querySelector('picture, img')
    || (imageCell?.matches?.('picture, img') ? imageCell : null);
  const championTitle = getElementText(championTitleCell);
  const classOf = getElementText(classOfCell);
  const championDescription = getElementText(championDescCell);
  const tags = parseTags(getElementText(tagsCell));

  // Hide raw authoring cells while keeping rows/cells in DOM for UE instrumentation
  fieldEntries.forEach(({ row, cells }) => {
    row.classList.add(
      `${BLOCK_CLASS}__source-row`,
      `${BLOCK_CLASS}__source-row--hidden`,
    );
    cells.forEach((cell) => {
      cell.classList.add(
        `${BLOCK_CLASS}__cell`,
        `${BLOCK_CLASS}__cell--hidden`,
      );
      cell.style.display = 'none';
    });
  });

  // 1. Portrait Media Column
  const mediaWrap = document.createElement('div');
  mediaWrap.className = `${BLOCK_CLASS}__media`;
  if (mediaEl) {
    const clonedMedia = mediaEl.cloneNode(true);
    const img = clonedMedia.tagName === 'IMG'
      ? clonedMedia
      : clonedMedia.querySelector('img');
    if (img && name && !img.alt) img.alt = name;
    mediaWrap.append(clonedMedia);
  }
  inner.append(mediaWrap);

  // 2. Content Column
  const content = document.createElement('div');
  content.className = `${BLOCK_CLASS}__content`;

  if (eyebrow) {
    const eyebrowEl = document.createElement('p');
    eyebrowEl.className = `${BLOCK_CLASS}__eyebrow`;
    eyebrowEl.textContent = eyebrow;
    content.append(eyebrowEl);
  }

  if (name) {
    const nameEl = document.createElement('h2');
    nameEl.className = `${BLOCK_CLASS}__name`;
    nameEl.textContent = name;
    content.append(nameEl);
  }

  if (championTitle || classOf || championDescription) {
    const championBox = document.createElement('div');
    championBox.className = `${BLOCK_CLASS}__champion`;

    if (championTitle || classOf) {
      const metaRow = document.createElement('div');
      metaRow.className = `${BLOCK_CLASS}__champion-meta`;

      if (championTitle) {
        const titleEl = document.createElement('p');
        titleEl.className = `${BLOCK_CLASS}__champion-title`;
        titleEl.textContent = championTitle;
        metaRow.append(titleEl);
      }

      if (classOf) {
        const classEl = document.createElement('span');
        classEl.className = `${BLOCK_CLASS}__class-of`;
        classEl.textContent = classOf;
        metaRow.append(classEl);
      }

      championBox.append(metaRow);
    }

    if (championDescription) {
      const descEl = document.createElement('p');
      descEl.className = `${BLOCK_CLASS}__champion-desc`;
      descEl.textContent = championDescription;
      championBox.append(descEl);
    }

    content.append(championBox);
  }

  if (bioHtml) {
    const bioEl = document.createElement('div');
    bioEl.className = `${BLOCK_CLASS}__bio`;
    bioEl.innerHTML = bioHtml;
    content.append(bioEl);
  }

  if (tags.length) {
    const tagsList = document.createElement('ul');
    tagsList.className = `${BLOCK_CLASS}__tags`;
    tags.forEach((tagText) => {
      const tagItem = document.createElement('li');
      tagItem.className = `${BLOCK_CLASS}__tag`;
      tagItem.textContent = tagText;
      tagsList.append(tagItem);
    });
    content.append(tagsList);
  }

  inner.append(content);

  // 3. Preserved Hidden Source Rows for Universal Editor
  const sources = document.createElement('div');
  sources.className = `${BLOCK_CLASS}__sources`;
  sources.style.display = 'none';
  sourceRows.forEach((row) => sources.append(row));
  inner.append(sources);

  block.replaceChildren(inner);
}
