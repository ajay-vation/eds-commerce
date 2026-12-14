const BLOCK_CLASS = 'persona';

function getText(el) {
  return el?.textContent?.trim() || '';
}

function getRichHtml(el) {
  if (!el) return '';
  const rich = el.querySelector('.richtext') || el;
  return rich.innerHTML?.trim() || '';
}

function findRow(rows, propName, fallbackIndex) {
  const matched = rows.find(
    (row) => row.getAttribute('data-aue-prop') === propName
      || Boolean(row.querySelector(`[data-aue-prop="${propName}"]`)),
  );
  return matched || rows[fallbackIndex] || null;
}

function getTarget(row, propName) {
  if (!row) return null;
  if (row.getAttribute('data-aue-prop') === propName) {
    return row.querySelector('div, p, picture, img, a') || row;
  }
  return row.querySelector(`[data-aue-prop="${propName}"]`) || row.firstElementChild || row;
}

function parseTags(raw) {
  return (raw || '')
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
}

export default function decorate(block) {
  block.classList.add(BLOCK_CLASS);

  const existingInner = block.querySelector(`:scope > .${BLOCK_CLASS}__inner`);
  const sourceRows = existingInner
    ? [...existingInner.querySelectorAll(`:scope > .${BLOCK_CLASS}__sources > [data-persona-source="true"]`)]
    : [...block.children];

  const inner = document.createElement('div');
  inner.className = `${BLOCK_CLASS}__inner`;

  if (!sourceRows.length) {
    block.replaceChildren(inner);
    return;
  }

  sourceRows.forEach((row) => row.setAttribute('data-persona-source', 'true'));

  const eyebrowRow = findRow(sourceRows, 'eyebrow', 0);
  const nameRow = findRow(sourceRows, 'name', 1);
  const bioRow = findRow(sourceRows, 'bio', 2);
  const imageRow = findRow(sourceRows, 'image', 3);
  const championTitleRow = findRow(sourceRows, 'championTitle', 4);
  const classOfRow = findRow(sourceRows, 'classOf', 5);
  const championDescRow = findRow(sourceRows, 'championDescription', 6);
  const tagsRow = findRow(sourceRows, 'tags', 7);
  const customClassesRow = findRow(sourceRows, 'classes_custom', 8);

  const customClasses = getText(getTarget(customClassesRow, 'classes_custom'));
  if (customClasses && /^[a-zA-Z0-9_-]+(\s+[a-zA-Z0-9_-]+)*$/.test(customClasses)) {
    customClasses.split(/\s+/).forEach((cls) => block.classList.add(cls));
  }

  const eyebrow = getText(getTarget(eyebrowRow, 'eyebrow'));
  const name = getText(getTarget(nameRow, 'name'));
  const bioHtml = getRichHtml(getTarget(bioRow, 'bio'));
  const mediaEl = getTarget(imageRow, 'image')?.querySelector('picture, img');
  const championTitle = getText(getTarget(championTitleRow, 'championTitle'));
  const classOf = getText(getTarget(classOfRow, 'classOf'));
  const championDescription = getText(getTarget(championDescRow, 'championDescription'));
  const tags = parseTags(getText(getTarget(tagsRow, 'tags')));

  const mediaWrap = document.createElement('div');
  mediaWrap.className = `${BLOCK_CLASS}__media`;
  if (mediaEl) {
    const clonedMedia = mediaEl.cloneNode(true);
    const img = clonedMedia.tagName === 'IMG' ? clonedMedia : clonedMedia.querySelector('img');
    if (img && name && !img.alt) img.alt = name;
    mediaWrap.append(clonedMedia);
  }
  inner.append(mediaWrap);

  const content = document.createElement('div');
  content.className = `${BLOCK_CLASS}__content`;

  if (eyebrow) {
    const el = document.createElement('p');
    el.className = `${BLOCK_CLASS}__eyebrow`;
    el.textContent = eyebrow;
    content.append(el);
  }

  if (name) {
    const el = document.createElement('h2');
    el.className = `${BLOCK_CLASS}__name`;
    el.textContent = name;
    content.append(el);
  }

  if (championTitle || classOf || championDescription) {
    const box = document.createElement('div');
    box.className = `${BLOCK_CLASS}__champion`;

    if (championTitle || classOf) {
      const meta = document.createElement('div');
      meta.className = `${BLOCK_CLASS}__champion-meta`;

      if (championTitle) {
        const titleEl = document.createElement('p');
        titleEl.className = `${BLOCK_CLASS}__champion-title`;
        titleEl.textContent = championTitle;
        meta.append(titleEl);
      }

      if (classOf) {
        const classEl = document.createElement('span');
        classEl.className = `${BLOCK_CLASS}__class-of`;
        classEl.textContent = classOf;
        meta.append(classEl);
      }

      box.append(meta);
    }

    if (championDescription) {
      const descEl = document.createElement('p');
      descEl.className = `${BLOCK_CLASS}__champion-desc`;
      descEl.textContent = championDescription;
      box.append(descEl);
    }

    content.append(box);
  }

  if (bioHtml) {
    const bioEl = document.createElement('div');
    bioEl.className = `${BLOCK_CLASS}__bio`;
    bioEl.innerHTML = bioHtml;
    content.append(bioEl);
  }

  if (tags.length) {
    const list = document.createElement('ul');
    list.className = `${BLOCK_CLASS}__tags`;
    tags.forEach((tagText) => {
      const li = document.createElement('li');
      li.className = `${BLOCK_CLASS}__tag`;
      li.textContent = tagText;
      list.append(li);
    });
    content.append(list);
  }

  inner.append(content);

  const sources = document.createElement('div');
  sources.className = `${BLOCK_CLASS}__sources`;
  sources.style.display = 'none';
  sourceRows.forEach((row) => sources.append(row));
  inner.append(sources);

  block.replaceChildren(inner);
}
