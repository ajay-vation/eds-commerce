function normalizeUrl(raw) {
  const value = (raw || '').trim();
  if (!value) return '';
  if (/^(https?:\/\/|\/|#|mailto:|tel:)/i.test(value)) return value;
  return `https://${value}`;
}

function getCellText(cell) {
  return cell?.textContent?.trim() || '';
}

function getCellHref(cell) {
  if (!cell) return '';
  const anchor = cell.querySelector('a');
  if (anchor) return anchor.getAttribute('href') || '';
  return normalizeUrl(getCellText(cell));
}

function isEditorItemRow(row) {
  const model = row.getAttribute('data-aue-model') || '';
  return model === 'partner-recognition-stat-item'
    || model === 'partner-recognition-logo-item'
    || Boolean(row.getAttribute('data-aue-resource'));
}

export default function decorate(block) {
  const existingInner = block.querySelector(':scope > .partner-recognition-inner');
  const sourceRows = existingInner
    ? [...existingInner.querySelectorAll(':scope > [data-pr-source-row="true"]')]
    : [...block.children];

  if (!sourceRows.length) return;

  const blockRows = [];
  const statItems = [];
  const logoItems = [];

  sourceRows.forEach((row) => {
    row.setAttribute('data-pr-source-row', 'true');
    const cells = [...row.children];
    const hasMedia = Boolean(row.querySelector('picture, img'));
    const model = row.getAttribute('data-aue-model') || '';

    if (hasMedia || model === 'partner-recognition-logo-item') {
      logoItems.push({ row, cells });
      return;
    }

    if (model === 'partner-recognition-stat-item' || (cells.length >= 2 && isEditorItemRow(row))) {
      statItems.push({ row, cells });
      return;
    }

    if (cells.length === 1) {
      blockRows.push(cells[0]);
    }
  });

  // Extract optional custom CSS classes from trailing single-cell row if present
  const lastBlockCell = blockRows[blockRows.length - 1];
  const lastText = getCellText(lastBlockCell);
  if (
    blockRows.length > 4
    && lastText
    && !lastBlockCell.querySelector('a, h1, h2, h3, h4')
    && /^[a-zA-Z0-9_-]+(\s+[a-zA-Z0-9_-]+)*$/.test(lastText)
  ) {
    lastText.split(/\s+/).forEach((cls) => block.classList.add(cls));
    blockRows.pop();
  }

  const [eyebrowCell, titleCell, ctaLabelCell, ctaLinkCell] = blockRows;
  const eyebrow = getCellText(eyebrowCell);
  const title = getCellText(titleCell);
  const ctaLabel = getCellText(ctaLabelCell);
  const ctaHref = getCellHref(ctaLinkCell);

  const inner = document.createElement('div');
  inner.className = 'partner-recognition-inner';

  // 1. Dynamic Stats Strip (keeps original row node & data-aue-* attributes)
  if (statItems.length) {
    const statsGrid = document.createElement('div');
    statsGrid.className = 'partner-recognition-stats';
    statsGrid.style.setProperty('--stat-count', String(statItems.length));

    statItems.forEach(({ row, cells }) => {
      const [statEyebrowCell, statValueCell, statDescCell] = cells;
      const sEyebrow = getCellText(statEyebrowCell);
      const sValue = getCellText(statValueCell);
      const sDesc = getCellText(statDescCell);

      row.classList.add('partner-recognition-stat');
      cells.forEach((c) => { c.style.display = 'none'; });

      let cardContent = row.querySelector(':scope > .partner-recognition-stat-body');
      if (!cardContent) {
        cardContent = document.createElement('div');
        cardContent.className = 'partner-recognition-stat-body';
        row.append(cardContent);
      }
      cardContent.replaceChildren();

      const eyebrowEl = document.createElement('p');
      eyebrowEl.className = 'partner-recognition-stat-eyebrow';
      eyebrowEl.textContent = sEyebrow || 'Stat Label';
      cardContent.append(eyebrowEl);

      const valueEl = document.createElement('p');
      valueEl.className = 'partner-recognition-stat-value';
      valueEl.textContent = sValue || '0';
      cardContent.append(valueEl);

      if (sDesc) {
        const descEl = document.createElement('p');
        descEl.className = 'partner-recognition-stat-desc';
        descEl.textContent = sDesc;
        cardContent.append(descEl);
      }

      statsGrid.append(row);
    });

    inner.append(statsGrid);
  }

  // 2. Middle Split Header
  if (eyebrow || title || ctaHref || ctaLabel) {
    const headerRow = document.createElement('div');
    headerRow.className = 'partner-recognition-header';

    const headerLeft = document.createElement('div');
    headerLeft.className = 'partner-recognition-header-content';

    if (eyebrow) {
      const eyebrowEl = document.createElement('p');
      eyebrowEl.className = 'partner-recognition-eyebrow';
      eyebrowEl.textContent = eyebrow;
      headerLeft.append(eyebrowEl);
    }

    if (title) {
      const heading = document.createElement('h2');
      heading.className = 'partner-recognition-title';
      heading.textContent = title;
      headerLeft.append(heading);
    }

    headerRow.append(headerLeft);

    if (ctaHref || ctaLabel) {
      const link = document.createElement('a');
      link.href = normalizeUrl(ctaHref) || '#';
      link.className = 'partner-recognition-cta';
      link.textContent = ctaLabel || ctaHref;
      if (/^https?:\/\//i.test(link.href) && !link.href.startsWith(window.location.origin)) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
      headerRow.append(link);
    }

    inner.append(headerRow);
  }

  // 3. Bottom Partner Logos Strip (keeps original row node & data-aue-* attributes)
  if (logoItems.length) {
    const logoList = document.createElement('div');
    logoList.className = 'partner-recognition-logos';

    logoItems.forEach(({ row, cells }) => {
      const [mediaCell, altCell, linkCell, styleCell] = cells;
      const picture = mediaCell?.querySelector('picture, img');
      const altText = getCellText(altCell);
      const rawStyle = getCellText(styleCell).toLowerCase();
      const logoStyle = rawStyle === 'highlight' ? 'highlight' : 'default';

      row.className = `partner-recognition-logo-item partner-recognition-logo-item--${logoStyle}`;
      cells.forEach((c) => { c.style.display = 'none'; });

      let logoBody = row.querySelector(':scope > .partner-recognition-logo-body');
      if (!logoBody) {
        logoBody = document.createElement('div');
        logoBody.className = 'partner-recognition-logo-body';
        row.append(logoBody);
      }
      logoBody.replaceChildren();

      if (picture) {
        const clonedMedia = picture.cloneNode(true);
        const img = clonedMedia.tagName === 'IMG' ? clonedMedia : clonedMedia.querySelector('img');
        if (img && altText) img.alt = altText;

        const href = getCellHref(linkCell);
        if (href) {
          const a = document.createElement('a');
          a.href = href;
          if (/^https?:\/\//i.test(href) && !href.startsWith(window.location.origin)) {
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
          }
          a.append(clonedMedia);
          logoBody.append(a);
        } else {
          logoBody.append(clonedMedia);
        }
      } else {
        const placeholder = document.createElement('span');
        placeholder.className = 'partner-recognition-logo-placeholder';
        placeholder.textContent = altText || 'Partner Logo';
        logoBody.append(placeholder);
      }

      logoList.append(row);
    });

    inner.append(logoList);
  }

  block.replaceChildren(inner);
}
