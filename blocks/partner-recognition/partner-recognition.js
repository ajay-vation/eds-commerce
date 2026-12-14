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

export default function decorate(block) {
  const rows = [...block.children];
  if (!rows.length) return;

  const blockRows = [];
  const statItems = [];
  const logoItems = [];

  rows.forEach((row) => {
    const cells = [...row.children];
    if (cells.length === 1) {
      blockRows.push(cells[0]);
      return;
    }

    const hasMedia = Boolean(row.querySelector('picture, img'));
    if (hasMedia) {
      logoItems.push(cells);
    } else if (cells.some((c) => getCellText(c))) {
      statItems.push(cells);
    }
  });

  // Extract optional custom CSS classes from the last block-level row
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

  // 1. Dynamic Stats Strip
  if (statItems.length) {
    const statsGrid = document.createElement('div');
    statsGrid.className = 'partner-recognition-stats';
    statsGrid.style.setProperty('--stat-count', String(statItems.length));

    statItems.forEach(([statEyebrowCell, statValueCell, statDescCell]) => {
      const card = document.createElement('div');
      card.className = 'partner-recognition-stat';

      const sEyebrow = getCellText(statEyebrowCell);
      const sValue = getCellText(statValueCell);
      const sDesc = getCellText(statDescCell);

      if (sEyebrow) {
        const el = document.createElement('p');
        el.className = 'partner-recognition-stat-eyebrow';
        el.textContent = sEyebrow;
        card.append(el);
      }

      if (sValue) {
        const el = document.createElement('p');
        el.className = 'partner-recognition-stat-value';
        el.textContent = sValue;
        card.append(el);
      }

      if (sDesc) {
        const el = document.createElement('p');
        el.className = 'partner-recognition-stat-desc';
        el.textContent = sDesc;
        card.append(el);
      }

      statsGrid.append(card);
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

  // 3. Bottom Partner Logos Strip (Default / Highlight)
  if (logoItems.length) {
    const logoList = document.createElement('ul');
    logoList.className = 'partner-recognition-logos';

    logoItems.forEach(([mediaCell, altCell, linkCell, styleCell]) => {
      const picture = mediaCell?.querySelector('picture, img');
      if (!picture) return;

      const altText = getCellText(altCell);
      const img = picture.tagName === 'IMG' ? picture : picture.querySelector('img');
      if (img && altText) img.alt = altText;

      const rawStyle = getCellText(styleCell).toLowerCase();
      const logoStyle = rawStyle === 'highlight' ? 'highlight' : 'default';

      const li = document.createElement('li');
      li.className = `partner-recognition-logo-item partner-recognition-logo-item--${logoStyle}`;

      const href = getCellHref(linkCell);
      if (href) {
        const a = document.createElement('a');
        a.href = href;
        if (/^https?:\/\//i.test(href) && !href.startsWith(window.location.origin)) {
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
        }
        a.append(picture);
        li.append(a);
      } else {
        li.append(picture);
      }

      logoList.append(li);
    });

    inner.append(logoList);
  }

  block.replaceChildren(inner);
}
