const VARIANTS = ['left', 'center', 'split'];

function normalizeUrl(raw) {
  const value = (raw || '').trim();
  if (!value) return '';
  if (/^(https?:\/\/|\/|#|mailto:|tel:)/i.test(value)) return value;
  return `https://${value}`;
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

  // Pass any custom class text from the last row directly onto block.classList
  const lastRow = rows[rows.length - 1];
  const lastCell = lastRow?.firstElementChild || lastRow;
  const customClassText = lastCell?.textContent?.trim() || '';

  if (rows.length > 1 && customClassText && !lastCell.querySelector('h1, h2, h3, h4, h5, h6, a, ul, ol')) {
    customClassText.split(/\s+/).forEach((cls) => block.classList.add(cls));
    rows.pop();
  }

  const variant = resolveVariant(block);
  block.classList.add(variant, `section-header--${variant}`);

  let eyebrowEl = null;
  let headingEl = null;
  const descriptionNodes = [];
  let ctaLabel = '';
  let ctaHref = '';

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
      ctaLabel = anchor.textContent.trim() || ctaLabel;
      return;
    }

    if (!ctaHref && /^(https?:\/\/|www\.|[\w-]+\.[a-z]{2,})(\/\S*)?$/i.test(text)) {
      ctaHref = normalizeUrl(text);
      return;
    }

    if (
      !headingEl
      && !eyebrowEl
      && cell.children.length === 1
      && cell.firstElementChild?.tagName === 'P'
      && text.length <= 40
    ) {
      eyebrowEl = cell.firstElementChild;
      return;
    }

    if (headingEl) {
      descriptionNodes.push(...cell.childNodes);
    } else if (!ctaLabel) {
      ctaLabel = text;
    }
  });

  if (ctaHref && !ctaLabel && descriptionNodes.length) {
    const last = descriptionNodes[descriptionNodes.length - 1];
    const lastText = (last.textContent || '').trim();
    if (lastText && lastText.length <= 40 && !last.querySelector?.('a, ul, ol')) {
      ctaLabel = lastText;
      descriptionNodes.pop();
    }
  }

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
      span.className = 'section-header-cta';
      span.textContent = ctaLabel;
      actionsWrap.append(span);
    }

    inner.append(actionsWrap);
  }

  block.replaceChildren(inner);
}
