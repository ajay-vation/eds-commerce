function normalizeUrl(raw) {
  const value = (raw || '').trim();
  if (!value) return '';
  if (/^(https?:\/\/|\/|#|mailto:|tel:)/i.test(value)) return value;
  return `https://${value}`;
}

function getRowText(row) {
  return row?.textContent?.trim() || '';
}

function getRowHref(row) {
  if (!row) return '';
  const anchor = row.querySelector('a');
  if (anchor) return anchor.getAttribute('href') || '';
  return normalizeUrl(getRowText(row));
}

export default function decorate(block) {
  const rows = [...block.children];
  if (!rows.length) return;

  // Extract optional custom CSS classes from trailing row if present
  const lastRow = rows[rows.length - 1];
  const lastText = getRowText(lastRow);
  if (
    rows.length > 9
    && lastText
    && !lastRow.querySelector('picture, img, a, h1, h2, h3, h4')
    && /^[a-zA-Z0-9_-]+(\s+[a-zA-Z0-9_-]+)*$/.test(lastText)
  ) {
    lastText.split(/\s+/).forEach((cls) => block.classList.add(cls));
    rows.pop();
  }

  const [
    eyebrowRow,
    firstNameRow,
    lastNameRow,
    bioRow,
    linkLabelRow,
    linkUrlRow,
    imageRow,
    badgeOrRoleRow,
    statementRow,
    pillarsRow,
  ] = rows;

  const eyebrow = getRowText(eyebrowRow);
  const firstName = getRowText(firstNameRow);
  const lastName = getRowText(lastNameRow);
  const fullName = [firstName, lastName].filter(Boolean).join(' ') || firstName || lastName;
  const linkLabel = getRowText(linkLabelRow);
  const linkHref = getRowHref(linkUrlRow);
  const badgeText = getRowText(badgeOrRoleRow);
  const pillars = getRowText(pillarsRow)
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  // Top Split Section
  const heroSplit = document.createElement('div');
  heroSplit.className = 'persona-split';

  const leftCol = document.createElement('div');
  leftCol.className = 'persona-left';

  if (eyebrow) {
    const eyebrowWrap = document.createElement('div');
    eyebrowWrap.className = 'persona-eyebrow-wrap';

    const line = document.createElement('span');
    line.className = 'persona-eyebrow-line';
    line.setAttribute('aria-hidden', 'true');

    const eyebrowEl = document.createElement('span');
    eyebrowEl.className = 'persona-eyebrow';
    eyebrowEl.textContent = eyebrow;

    eyebrowWrap.append(line, eyebrowEl);
    leftCol.append(eyebrowWrap);
  }

  if (firstName || lastName) {
    const heading = document.createElement('h1');
    heading.className = 'persona-heading';

    if (firstName) {
      const firstSpan = document.createElement('span');
      firstSpan.className = 'persona-first-name';
      firstSpan.textContent = firstName;
      heading.append(firstSpan);
    }

    if (lastName) {
      const lastSpan = document.createElement('span');
      lastSpan.className = 'persona-last-name';
      lastSpan.textContent = lastName;

      const dot = document.createElement('span');
      dot.className = 'persona-heading-dot';
      dot.setAttribute('aria-hidden', 'true');
      dot.textContent = '.';

      lastSpan.append(dot);
      heading.append(lastSpan);
    }

    leftCol.append(heading);
  }

  const bioCell = bioRow?.firstElementChild || bioRow;
  if (bioCell && bioCell.textContent.trim()) {
    const bioWrap = document.createElement('div');
    bioWrap.className = 'persona-bio';
    bioWrap.append(...bioCell.childNodes);
    leftCol.append(bioWrap);
  }

  if (linkHref || linkLabel) {
    const anchor = document.createElement('a');
    anchor.href = normalizeUrl(linkHref) || '#';
    anchor.className = 'persona-link';

    const labelSpan = document.createElement('span');
    labelSpan.textContent = linkLabel || linkHref;

    const arrowSpan = document.createElement('span');
    arrowSpan.className = 'persona-link-arrow';
    arrowSpan.setAttribute('aria-hidden', 'true');
    arrowSpan.textContent = '↗';

    anchor.append(labelSpan, arrowSpan);
    if (
      /^https?:\/\//i.test(anchor.href)
      && !anchor.href.startsWith(window.location.origin)
    ) {
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
    }
    leftCol.append(anchor);
  }

  // Right Media Panel
  const rightCol = document.createElement('div');
  rightCol.className = 'persona-media';

  if (badgeText) {
    const topBadge = document.createElement('span');
    topBadge.className = 'persona-top-badge';
    topBadge.textContent = badgeText;
    rightCol.append(topBadge);
  }

  const picture = imageRow?.querySelector('picture, img');
  if (picture) {
    rightCol.append(picture);
  }

  if (fullName || badgeText) {
    const overlay = document.createElement('div');
    overlay.className = 'persona-media-overlay';

    if (fullName) {
      const overlayName = document.createElement('h2');
      overlayName.className = 'persona-media-name';
      overlayName.textContent = fullName;
      overlay.append(overlayName);
    }

    if (badgeText) {
      const overlaySub = document.createElement('p');
      overlaySub.className = 'persona-media-role';
      overlaySub.textContent = badgeText;
      overlay.append(overlaySub);
    }

    rightCol.append(overlay);
  }

  heroSplit.append(leftCol, rightCol);

  // Bottom Strip: Statement + Numbered 01 / 02 / 03 Pillars
  const footerStrip = document.createElement('div');
  footerStrip.className = 'persona-footer';

  const statementCell = statementRow?.firstElementChild || statementRow;
  if (statementCell && statementCell.textContent.trim()) {
    const statementWrap = document.createElement('div');
    statementWrap.className = 'persona-statement';
    statementWrap.append(...statementCell.childNodes);
    footerStrip.append(statementWrap);
  }

  if (pillars.length) {
    const pillarList = document.createElement('ol');
    pillarList.className = 'persona-pillars';

    pillars.forEach((pillarText, index) => {
      const item = document.createElement('li');
      item.className = 'persona-pillar';

      const num = document.createElement('span');
      num.className = 'persona-pillar-num';
      num.textContent = String(index + 1).padStart(2, '0');

      const label = document.createElement('span');
      label.className = 'persona-pillar-label';
      label.textContent = pillarText;

      item.append(num, label);
      pillarList.append(item);
    });

    footerStrip.append(pillarList);
  }

  const inner = document.createElement('div');
  inner.className = 'persona-inner';
  inner.append(heroSplit);

  if (footerStrip.children.length) {
    inner.append(footerStrip);
  }

  block.replaceChildren(inner);
}
