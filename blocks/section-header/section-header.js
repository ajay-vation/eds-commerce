const VARIANTS = ['left', 'center', 'split'];

function normalizeUrl(raw) {
  const value = (raw || '').trim();
  if (!value) return '';
  if (/^(https?:\/\/|\/|#|mailto:|tel:)/i.test(value)) return value;
  return `https://${value}`;
}

function isUrlOrPath(value) {
  const v = (value || '').trim();
  if (!v) return false;
  return (
    /^(https?:\/\/|www\.|mailto:|tel:|\/)/i.test(v)
    || /^[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(v)
  );
}

function isSentenceLike(value) {
  return /[.!?]$/.test((value || '').trim());
}

function resolveVariant(block) {
  const classList = [...block.classList].map((c) => c.toLowerCase());
  const matched = VARIANTS.find(
    (v) => classList.includes(v) || classList.includes(`section-header--${v}`),
  );
  return matched || 'left';
}

export default function decorate(block) {
  const rows = [...block.children];
  if (!rows.length) return;

  // 1. Extract optional custom CSS classes from the last row if present
  const lastRow = rows[rows.length - 1];
  const lastCell = lastRow?.firstElementChild || lastRow;
  const lastText = lastCell?.textContent?.trim() || '';
  if (
    rows.length > 1
    && lastText
    && !lastCell.querySelector('h1, h2, h3, h4, h5, h6, a, ul, ol')
    && !isUrlOrPath(lastText)
    && /^[a-zA-Z0-9_-]+(\s+[a-zA-Z0-9_-]+)*$/.test(lastText)
  ) {
    lastText.split(/\s+/).forEach((cls) => block.classList.add(cls));
    rows.pop();
  }

  const variant = resolveVariant(block);
  block.classList.add(variant, `section-header--${variant}`);

  let eyebrowEl = null;
  let headingEl = null;
  let ctaLabel = '';
  let ctaHref = '';
  const candidateRows = [];

  // 2. First pass: extract heading, anchor, URL/path, and explicit CTA label rows
  rows.forEach((row) => {
    const cell = row.firstElementChild || row;
    const heading = cell.querySelector('h1, h2, h3, h4, h5, h6');
    const anchor = cell.querySelector('a');
    const text = cell.textContent.trim();

    if (!text && !heading && !anchor) return;

    if (heading && !headingEl) {
      headingEl = heading;
      return;
    }

    if (anchor && !ctaHref) {
      ctaHref = anchor.getAttribute('href') || '';
      if (anchor.textContent.trim()) {
        ctaLabel = anchor.textContent.trim();
      }
      return;
    }

    if (!ctaHref && isUrlOrPath(text)) {
      ctaHref = normalizeUrl(text);
      return;
    }

    // Explicit "CTA label" text always belongs to the CTA
    if (!ctaLabel && /^cta\s*label$/i.test(text)) {
      ctaLabel = text;
      return;
    }

    candidateRows.push({
      cell,
      text,
      beforeHeading: !headingEl,
    });
  });

  // 3. Second pass: assign eyebrow (before heading), trailing CTA label, and description
  const descriptionNodes = [];

  candidateRows.forEach(({ cell, text, beforeHeading }, idx) => {
    const isLast = idx === candidateRows.length - 1;
    const hasBlockChildren = Boolean(cell.querySelector('h1, h2, h3, h4, h5, h6, a, ul, ol, img'));
    const isShortText = !hasBlockChildren && text.length > 0 && text.length <= 65;

    if (beforeHeading && !eyebrowEl && isShortText && !isSentenceLike(text)) {
      if (cell.firstElementChild?.tagName === 'P' && cell.children.length === 1) {
        eyebrowEl = cell.firstElementChild;
      } else {
        const p = document.createElement('p');
        p.textContent = text;
        eyebrowEl = p;
      }
      return;
    }

    // Trailing short plain text becomes CTA label when a link exists
    if (!beforeHeading && ctaHref && !ctaLabel && isLast && isShortText) {
      ctaLabel = text;
      return;
    }

    // Also pull out any standalone <p> inside the cell whose text is "CTA label"
    const cleanNodes = [...cell.childNodes].filter((node) => {
      const nodeText = (node.textContent || '').trim();
      if (!ctaLabel && /^cta\s*label$/i.test(nodeText)) {
        ctaLabel = nodeText;
        return false;
      }
      return true;
    });

    descriptionNodes.push(...cleanNodes);
  });

  // 4. Build DOM structure
  const contentWrap = document.createElement('div');
  contentWrap.className = 'section-header-content';

  if (eyebrowEl) {
    eyebrowEl.className = 'section-header-eyebrow';
    contentWrap.append(eyebrowEl);
  }

  if (headingEl) {
    headingEl.classList.add('section-header-title');
    contentWrap.append(headingEl);
  }

  if (descriptionNodes.length) {
    const descWrap = document.createElement('div');
    descWrap.className = 'section-header-description';
    descWrap.append(...descriptionNodes);
    contentWrap.append(descWrap);
  }

  const inner = document.createElement('div');
  inner.className = 'section-header-inner';
  inner.append(contentWrap);

  if (ctaHref || ctaLabel) {
    const actionsWrap = document.createElement('div');
    actionsWrap.className = 'section-header-actions';

    if (ctaHref) {
      const link = document.createElement('a');
      link.href = normalizeUrl(ctaHref);
      link.className = 'button primary section-header-cta';
      link.textContent = ctaLabel || 'Learn more';
      if (/^https?:\/\//i.test(link.href) && !link.href.startsWith(window.location.origin)) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
      actionsWrap.append(link);
    } else {
      const span = document.createElement('span');
      span.className = 'button primary section-header-cta';
      span.textContent = ctaLabel;
      actionsWrap.append(span);
    }

    inner.append(actionsWrap);
  }

  block.replaceChildren(inner);
}
