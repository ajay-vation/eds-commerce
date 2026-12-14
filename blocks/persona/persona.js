const BLOCK_CLASS = 'persona';

function getCellText(cell) {
  return cell?.textContent?.trim() || '';
}

function getCellHtml(cell) {
  if (!cell) return '';
  const richEl = cell.querySelector('.richtext, div, p');
  return (richEl ? richEl.innerHTML : cell.innerHTML)?.trim() || '';
}

function parseTags(rawTags) {
  return (rawTags || '')
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
}

export default function decorate(block) {
  block.classList.add(BLOCK_CLASS);

  const existingInner = block.querySelector(`:scope > .${BLOCK_CLASS}__inner`);
  const sourceRows = existingInner
    ? [...existingInner.querySelectorAll(':scope > [data-persona-source-row="true"]')]
    : [...block.children];

  if (!sourceRows.length) return;

  const fieldRows = [];
  sourceRows.forEach((row) => {
    row.setAttribute('data-persona-source-row', 'true');
    const firstCell = [...row.children].find(
      (c) => !c.classList.contains(`${BLOCK_CLASS}__content`),
    );
    if (firstCell) {
      fieldRows.push({ row, cell: firstCell });
    }
  });

  // Expected field order from `persona` model:
  // 0: eyebrow
  // 1: name
  // 2: bio (richtext)
  // 3: image (reference -> picture/img)
  // 4: championTitle
  // 5: classOf
  // 6: championDescription
  // 7: tags (comma-separated)
  // 8: classes_custom
  const customClasses = getCellText(fieldRows[8]?.cell);
  if (customClasses && /^[a-zA-Z0-9_-]+(\s+[a-zA-Z0-9_-]+)*$/.test(customClasses)) {
    customClasses.split(/\s+/).forEach((cls) => block.classList.add(cls));
  }

  const eyebrow = getCellText(fieldRows[0]?.cell);
  const name = getCellText(fieldRows[1]?.cell);
  const bioHtml = getCellHtml(fieldRows[2]?.cell);
  const mediaEl = fieldRows[3]?.cell?.querySelector('picture, img');
  const championTitle = getCellText(fieldRows[4]?.cell);
  const classOf = getCellText(fieldRows[5]?.cell);
  const championDescription = getCellText(fieldRows[6]?.cell);
  const tags = parseTags(getCellText(fieldRows[7]?.cell));

  // Hide raw authoring rows while keeping them in DOM for UE instrumentation
  fieldRows.forEach(({ row, cell }) => {
    row.classList.add(`${BLOCK_CLASS}__source-row`, `${BLOCK_CLASS}__source-row--hidden`);
    cell.classList.add(`${BLOCK_CLASS}__cell`, `${BLOCK_CLASS}__cell--hidden`);
    cell.style.display = 'none';
  });

  const inner = document.createElement('div');
  inner.className = `${BLOCK_CLASS}__inner`;

  // Media / Portrait Column
  if (mediaEl) {
    const mediaWrapper = document.createElement('div');
    mediaWrapper.className = `${BLOCK_CLASS}__media`;

    const clonedMedia = mediaEl.cloneNode(true);
    const img = clonedMedia.tagName === 'IMG' ? clonedMedia : clonedMedia.querySelector('img');
    if (img && name && !img.alt) {
      img.alt = name;
    }

    mediaWrapper.append(clonedMedia);
    inner.append(mediaWrapper);
  }

  // Content Column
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
    const badgeBox = document.createElement('div');
    badgeBox.className = `${BLOCK_CLASS}__champion`;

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

      badgeBox.append(metaRow);
    }

    if (championDescription) {
      const descEl = document.createElement('p');
      descEl.className = `${BLOCK_CLASS}__champion-desc`;
      descEl.textContent = championDescription;
      badgeBox.append(descEl);
    }

    content.append(badgeBox);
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

  // Preserve source rows at the end inside inner/block so UE tracking stays intact
  const sourceGroup = document.createElement('div');
  sourceGroup.className = `${BLOCK_CLASS}__sources`;
  sourceGroup.style.display = 'none';
  fieldRows.forEach(({ row }) => sourceGroup.append(row));

  inner.append(sourceGroup);
  block.replaceChildren(inner);
}
