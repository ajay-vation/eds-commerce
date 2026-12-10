import { createOptimizedPicture, decorateIcons } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

const BACKGROUND_VARIANTS = ['transparent', 'light', 'dark', 'gradient', 'bg'];
const CARD_VARIANTS = ['default', 'background', 'overlay', 'profile', 'text-only'];

function extractAssetUrl(cell) {
  if (!cell) return '';
  const img = cell.querySelector('img');
  if (img?.getAttribute('src')) return img.getAttribute('src').trim();
  const anchor = cell.querySelector('a[href]');
  if (anchor?.getAttribute('href')) return anchor.getAttribute('href').trim();
  const text = cell.textContent.trim();
  return text.startsWith('/') || text.startsWith('http') ? text : '';
}

function applyBlockBackground(block, bgValue, bgAssetUrl) {
  const normalized = (bgValue || '').toLowerCase().trim();
  const variant = BACKGROUND_VARIANTS.includes(normalized) ? normalized : 'dark';

  block.classList.remove(...BACKGROUND_VARIANTS.map((v) => `cards--bg-${v}`));
  block.classList.add(`cards--bg-${variant}`);

  const existingBgEl = block.querySelector(':scope > .cards__bg-media');
  if (bgAssetUrl) {
    const pic = createOptimizedPicture(bgAssetUrl, '', false, [{ width: '1440' }]);
    let bgMedia = existingBgEl;
    if (!bgMedia) {
      bgMedia = document.createElement('div');
      bgMedia.className = 'cards__bg-media';
      block.prepend(bgMedia);
    }
    bgMedia.replaceChildren(pic);
  } else {
    existingBgEl?.remove();
  }
}

function buildCardElement(row) {
  const li = document.createElement('li');
  li.className = 'cards__card';
  moveInstrumentation(row, li);

  const cells = [...row.children];

  // Expected field order from `card` model:
  // 0: bg | 1: image | 2: badge | 3: category | 4: title | 5: description | 6: tags | 7: ctaText | 8: ctaLink | 9: variant
  const cardBgUrl = extractAssetUrl(cells[0]);
  const cardImgEl = cells[1]?.querySelector('img');
  const cardImgUrl = extractAssetUrl(cells[1]);
  const badgeText = cells[2]?.textContent.trim() || '';
  const categoryText = cells[3]?.textContent.trim() || '';
  const titleHtml = cells[4]?.innerHTML.trim() || '';
  const descHtml = cells[5]?.innerHTML.trim() || '';
  const tagsText = cells[6]?.textContent.trim() || '';
  const ctaText = cells[7]?.textContent.trim() || '';
  const ctaHref = cells[8]?.querySelector('a')?.getAttribute('href')?.trim()
    || cells[8]?.textContent.trim()
    || '';
  const rawVariant = (cells[9]?.textContent.trim() || cells[0]?.textContent.trim() || 'default').toLowerCase();

  const variant = CARD_VARIANTS.includes(rawVariant) ? rawVariant : 'default';
  li.classList.add(`cards__card--${variant}`);

  if (cardBgUrl) {
    const bgWrap = document.createElement('div');
    bgWrap.className = 'cards__card-bg';
    const bgPic = createOptimizedPicture(cardBgUrl, '', false, [{ width: '750' }]);
    bgWrap.append(bgPic);
    li.append(bgWrap);
  }

  if (variant !== 'text-only' && cardImgUrl) {
    const mediaWrap = document.createElement('div');
    mediaWrap.className = 'cards__card-image';
    const altText = cardImgEl?.getAttribute('alt') || categoryText || '';
    const pic = createOptimizedPicture(cardImgUrl, altText, false, [{ width: '750' }]);
    if (cardImgEl) {
      moveInstrumentation(cardImgEl, pic.querySelector('img'));
    }
    mediaWrap.append(pic);
    li.append(mediaWrap);
  }

  const body = document.createElement('div');
  body.className = 'cards__card-body';

  if (badgeText) {
    const badge = document.createElement('span');
    badge.className = 'cards__card-badge';
    if (cells[2]) moveInstrumentation(cells[2], badge);
    badge.textContent = badgeText;
    body.append(badge);
  }

  if (categoryText) {
    const category = document.createElement('p');
    category.className = 'cards__card-category';
    if (cells[3]) moveInstrumentation(cells[3], category);
    category.textContent = categoryText;
    body.append(category);
  }

  if (titleHtml) {
    const titleEl = document.createElement('div');
    titleEl.className = 'cards__card-title';
    if (cells[4]) moveInstrumentation(cells[4], titleEl);
    titleEl.innerHTML = titleHtml;
    body.append(titleEl);
  }

  if (descHtml) {
    const descEl = document.createElement('div');
    descEl.className = 'cards__card-description';
    if (cells[5]) moveInstrumentation(cells[5], descEl);
    descEl.innerHTML = descHtml;
    body.append(descEl);
  }

  if (tagsText) {
    const tagList = document.createElement('ul');
    tagList.className = 'cards__card-tags';
    tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .forEach((tagLabel) => {
        const tagItem = document.createElement('li');
        tagItem.className = 'cards__card-tag';
        tagItem.textContent = tagLabel;
        tagList.append(tagItem);
      });
    if (tagList.children.length > 0) {
      body.append(tagList);
    }
  }

  if (ctaText || ctaHref) {
    const ctaEl = document.createElement('a');
    ctaEl.className = 'cards__card-cta button';
    if (cells[8]) moveInstrumentation(cells[8], ctaEl);

    if (ctaText) {
      ctaEl.textContent = ctaText;
    } else {
      const icon = document.createElement('span');
      icon.className = 'icon icon-action_arrow';
      ctaEl.append(icon);
      ctaEl.setAttribute('aria-label', 'Learn more');
    }

    ctaEl.href = ctaHref || '#';
    decorateIcons(ctaEl);
    body.append(ctaEl);
  }

  if (body.children.length > 0) {
    li.append(body);
  }

  return li;
}

export default function decorate(block) {
  if (block.dataset.cardsDecorating === 'true') return;
  block.dataset.cardsDecorating = 'true';

  try {
    const rows = [...block.children];
    let bgVariant = 'dark';
    let bgAssetUrl = '';
    const cardRows = [];

    rows.forEach((row) => {
      const isItemRow = row.hasAttribute('data-aue-resource')
        || row.getAttribute('data-aue-type') === 'component'
        || row.children.length >= 4
        || Boolean(row.querySelector('picture, img'));

      if (isItemRow) {
        cardRows.push(row);
        return;
      }

      const text = row.textContent.trim();
      const lower = text.toLowerCase();

      if (BACKGROUND_VARIANTS.includes(lower)) {
        bgVariant = lower;
        return;
      }

      const asset = extractAssetUrl(row);
      if (asset) {
        bgAssetUrl = asset;
      }
    });

    applyBlockBackground(block, bgVariant, bgAssetUrl);
    const fragment = document.createDocumentFragment();

    const ul = document.createElement('ul');
    ul.className = 'cards__list';
    cardRows.forEach((row) => {
      ul.append(buildCardElement(row));
    });
    fragment.append(ul);

    block.replaceChildren(fragment);
  } finally {
    delete block.dataset.cardsDecorating;
  }
}
