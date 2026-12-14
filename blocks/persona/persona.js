const BLOCK_CLASS = 'persona';

function stripQuotes(value) {
  return (value || '').trim().replace(/^["']+|["']+$/g, '').trim();
}

function getElementText(el) {
  if (!el) return '';
  const direct = stripQuotes(el.textContent || '');
  if (direct) return direct;

  const childTexts = [...(el.querySelectorAll?.('p, span, div, a') || [])]
    .map((node) => stripQuotes(node.textContent || ''))
    .filter(Boolean);

  return childTexts[0] || '';
}

function isUrlValue(value) {
  const cleaned = stripQuotes(value);
  return /^(https?:\/\/|\/)/i.test(cleaned);
}

function isValidHref(href) {
  const cleaned = stripQuotes(href);
  return Boolean(cleaned) && cleaned !== '#';
}

function extractBioAndAction(el) {
  if (!el) return { bioHtml: '', actionLink: null };

  const source = el.querySelector('.richtext') || el;
  const clone = source.cloneNode(true);
  const anchors = [...clone.querySelectorAll('a[href]')];
  const trailingLink = anchors.length ? anchors[anchors.length - 1] : null;

  let actionLink = null;
  if (trailingLink) {
    const href = stripQuotes(trailingLink.getAttribute('href') || '');
    const label = stripQuotes(trailingLink.textContent || '');
    if (isValidHref(href) && !/\/default\/?$/i.test(href)) {
      actionLink = {
        href,
        label: label || 'Learn more',
      };
      const parentP = trailingLink.closest('p');
      if (
        parentP
        && stripQuotes(parentP.textContent || '') === stripQuotes(trailingLink.textContent || '')
      ) {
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

function findPropElement(root, propNames) {
  const names = Array.isArray(propNames) ? propNames : [propNames];
  if (!root) return null;

  return names.reduce((found, name) => {
    if (found) return found;
    if (root.getAttribute?.('data-aue-prop') === name) return root;
    return (
      root.querySelector?.(`[data-aue-prop="${name}"], [data-field-name="${name}"], [name="${name}"]`)
      || null
    );
  }, null);
}

function findRowByProp(rows, propNames, fallbackIndex) {
  const matched = rows.find((row) => Boolean(findPropElement(row, propNames)));
  if (matched) return matched;

  const fallback = rows[fallbackIndex] || null;
  if (!fallback) return null;

  const explicitProp = fallback.getAttribute('data-aue-prop');
  const names = Array.isArray(propNames) ? propNames : [propNames];
  if (explicitProp && !names.includes(explicitProp)) return null;

  return fallback;
}

function resolveFieldCell(row, propNames) {
  if (!row) return null;

  const propEl = findPropElement(row, propNames);
  if (propEl) {
    return propEl.querySelector('a, picture, img, p, div, span') || propEl;
  }

  const candidate = [...row.children].find(
    (c) => !c.classList.contains(`${BLOCK_CLASS}__inner`)
      && !c.classList.contains(`${BLOCK_CLASS}__media`)
      && !c.classList.contains(`${BLOCK_CLASS}__content`)
      && stripQuotes(c.textContent || '').length > 0,
  );

  return candidate || row.firstElementChild || row;
}

function findValueByProp(rows, block, propNames) {
  const names = Array.isArray(propNames) ? propNames : [propNames];
  const scopes = [block, ...rows];

  const propEl = scopes.reduce((found, root) => {
    if (found) return found;
    return names.reduce((innerFound, name) => {
      if (innerFound) return innerFound;
      if (root.getAttribute?.('data-aue-prop') === name) return root;
      return root.querySelector?.(`[data-aue-prop="${name}"], [data-field-name="${name}"]`) || null;
    }, null);
  }, null);

  return propEl ? getElementText(propEl) : '';
}

function extractLinkHref(cell) {
  if (!cell) return '';
  const anchor = cell.querySelector('a[href]');
  if (anchor) return stripQuotes(anchor.getAttribute('href') || '');
  return getElementText(cell);
}

function resolveCtaData(rawText, rawLink, bioAction) {
  const text = stripQuotes(rawText);
  const link = stripQuotes(rawLink);

  if (isValidHref(link) && !isUrlValue(text)) {
    return {
      href: link,
      label: text || bioAction?.label || 'Learn more',
    };
  }

  if (isUrlValue(text) && link && !isUrlValue(link)) {
    return {
      href: text,
      label: link,
    };
  }

  if (isValidHref(link)) {
    return {
      href: link,
      label: text || bioAction?.label || 'Learn more',
    };
  }

  if (isUrlValue(text)) {
    return {
      href: text,
      label: bioAction?.label || 'Learn more',
    };
  }

  if (bioAction) {
    return {
      href: bioAction.href,
      label: text || bioAction.label,
    };
  }

  if (text) {
    return {
      href: '#persona-cta',
      label: text,
    };
  }

  return null;
}

function parseTags(raw) {
  return (raw || '')
    .split(',')
    .map((tag) => stripQuotes(tag))
    .filter(Boolean);
}

export default function decorate(block) {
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

  const fieldEntries = sourceRows.map((row) => {
    row.setAttribute('data-persona-source-row', 'true');
    const cells = [...row.children].filter(
      (c) => !c.classList.contains(`${BLOCK_CLASS}__cell-body`),
    );
    return { row, cells };
  });

  const rowsOnly = fieldEntries.map((entry) => entry.row);

  const eyebrowRow = findRowByProp(rowsOnly, ['eyebrow'], 0);
  const nameRow = findRowByProp(rowsOnly, ['personaName', 'name'], 1);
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
  const ctaTextRow = findRowByProp(rowsOnly, ['meetAdobeText'], 9);
  const ctaLinkRow = findRowByProp(rowsOnly, ['meetAdobeLink'], 10);

  const eyebrowCell = resolveFieldCell(eyebrowRow, ['eyebrow']);
  const nameCell = resolveFieldCell(nameRow, ['personaName', 'name']);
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
  const ctaTextCell = resolveFieldCell(ctaTextRow, ['ctaText']);
  const ctaLinkCell = resolveFieldCell(ctaLinkRow, ['ctaLink']);

  const customClasses = getElementText(customClassesCell);
  if (
    customClasses
    && /^[a-zA-Z0-9_-]+(\s+[a-zA-Z0-9_-]+)*$/.test(customClasses)
  ) {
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

  const ctaText = findValueByProp(rowsOnly, block, ['ctaText']) || getElementText(ctaTextCell);
  const ctaLink = findValueByProp(rowsOnly, block, ['ctaLink']) || extractLinkHref(ctaLinkCell);
  const resolvedCta = resolveCtaData(ctaText, ctaLink, actionLink);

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

  if (classOf) {
    const classBadge = document.createElement('span');
    classBadge.className = `${BLOCK_CLASS}__class-badge`;
    classBadge.textContent = `Class of ${classOf}`;
    mediaWrap.append(classBadge);
  }

  inner.append(mediaWrap);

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

    if (bioHtml && bioHtml.replace(/<[^>]+>/g, '').trim() !== summaryText) {
      const bioEl = document.createElement('div');
      bioEl.className = `${BLOCK_CLASS}__bio`;
      bioEl.innerHTML = bioHtml;
      bodyWrap.append(bioEl);
    }

    if (summaryText) {
      const summaryEl = document.createElement('p');
      summaryEl.className = `${BLOCK_CLASS}__summary`;
      summaryEl.textContent = summaryText;
      bodyWrap.append(summaryEl);
    }

    content.append(bodyWrap);
  }

  if (tags.length || resolvedCta) {
    const footer = document.createElement('div');
    footer.className = `${BLOCK_CLASS}__footer`;
    footer.style.display = 'flex';
    footer.style.alignItems = 'center';
    footer.style.justifyContent = 'space-between';
    footer.style.gap = '16px';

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

    if (resolvedCta) {
      const cta = document.createElement('a');
      cta.href = resolvedCta.href;
      cta.className = `${BLOCK_CLASS}__cta`;
      cta.style.display = 'inline-flex';
      cta.style.alignItems = 'center';
      cta.style.gap = '10px';
      cta.style.whiteSpace = 'nowrap';
      cta.style.flexShrink = '0';

      const labelSpan = document.createElement('span');
      labelSpan.className = `${BLOCK_CLASS}__cta-label`;
      labelSpan.textContent = resolvedCta.label;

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
