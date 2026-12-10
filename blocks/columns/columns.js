const INVALID_CLASS_START = /^[^a-z_-]+/i;

function sanitizeClassTokens(rawValue = '') {
  return String(rawValue)
    .trim()
    .split(/[\s,]+/)
    .map((token) => token
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '')
      .replace(INVALID_CLASS_START, ''))
    .filter(Boolean);
}

function extractAuthoredClass(block) {
  // 1. Check attributes first
  const fromAttr = block.dataset.className
    || block.dataset.classes
    || block.dataset.class
    || block.getAttribute('data-class-name')
    || block.getAttribute('class-name')
    || block.getAttribute('classes')
    || '';

  if (fromAttr) {
    return fromAttr;
  }

  // 2. Check if UE rendered a property row with a single text cell before actual column rows
  const children = [...block.children];
  if (children.length > 1) {
    const firstChild = children[0];
    const cells = [...firstChild.children];
    const hasMedia = firstChild.querySelector('picture, img, h1, h2, h3, .button-wrapper');

    if (cells.length === 1 && !hasMedia) {
      const text = cells[0].textContent.trim();
      // Only treat as a class row if it looks like class token(s), not regular sentence text
      if (text && /^[a-z0-9_-\s,]+$/i.test(text) && text.split(/\s+/).length <= 3) {
        firstChild.remove();
        return text;
      }
    }
  }

  return '';
}

function applyAuthoredClassName(block) {
  const rawClass = extractAuthoredClass(block);
  const classTokens = sanitizeClassTokens(rawClass);

  if (classTokens.length) {
    block.classList.add(...classTokens);
    block.closest('.section')?.classList.add(...classTokens);
  }
}

export default function decorate(block) {
  applyAuthoredClassName(block);

  const rows = [...block.children];
  const firstRowCols = rows[0] ? [...rows[0].children] : [];

  if (firstRowCols.length > 0) {
    block.classList.add(`columns-${firstRowCols.length}-cols`);
  }

  rows.forEach((row) => {
    row.classList.add('columns-row');

    [...row.children].forEach((col, index) => {
      col.classList.add('columns-col', `columns-col-${index + 1}`);

      const pictures = col.querySelectorAll('picture');
      if (pictures.length > 1) {
        col.classList.add('columns-multi-img-col');
        block.classList.add('columns-has-multi-img');
      } else if (pictures.length === 1 && col.children.length === 1) {
        col.classList.add('columns-img-col');
      }
    });
  });
}
