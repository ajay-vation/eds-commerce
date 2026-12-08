const CAROUSEL_TYPES = ['default', 'minimal', 'hero'];

function hasEditorAttrs(el) {
  return [...el.attributes].some(
    (attr) => attr.name.startsWith('data-aue-') || attr.name.startsWith('data-richtext-'),
  );
}

function isRowEmpty(row) {
  const hasMedia = Boolean(row.querySelector('picture, img, video, svg'));
  const hasText = row.textContent.trim().length > 0;
  return !hasMedia && !hasText;
}

function extractCarouselType(row) {
  if (!row) return '';
  const normalized = row.textContent
    .trim()
    .replace(/^["']|["']$/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-');

  return CAROUSEL_TYPES.includes(normalized) ? normalized : '';
}

function extractVideoSrc(row) {
  if (!row) return '';
  const anchor = row.querySelector('a[href]');
  const rawHref = anchor?.getAttribute('href')?.trim() || '';

  const videoEl = row.querySelector('video[src], video source[src]');
  const srcAttr = videoEl?.getAttribute('src')?.trim() || '';

  const text = row.textContent.trim();
  const candidate = rawHref || srcAttr || (
    text.startsWith('/') || text.startsWith('http') ? text : ''
  );

  if (!candidate) return '';

  try {
    const parsed = new URL(candidate, window.location.origin);
    if (parsed.hostname.includes('adobeaemcloud.com') && parsed.pathname.startsWith('/content/dam/')) {
      return `${parsed.pathname}${parsed.search}`;
    }
    return candidate;
  } catch {
    return candidate;
  }
}

export default function decorate(block) {
  console.log(block)
  const existingSlides = [
    ...block.querySelectorAll('.carousel__inner .carousel__item'),
  ];
  const existingTitle = block.querySelector(':scope > .carousel__title');

  const rawDirectChildren = [...block.children].filter(
    (child) => !child.classList.contains('carousel-bg-video')
      && !child.classList.contains('carousel__inner')
      && !child.classList.contains('carousel__control')
      && !child.classList.contains('carousel__dots')
      && !child.classList.contains('carousel__title'),
  );

  const activeRows = rawDirectChildren.filter((row) => {
    if (isRowEmpty(row) && !hasEditorAttrs(row)) {
      row.remove();
      return false;
    }
    return true;
  });

  let carouselType = '';
  let videoSrc = '';
  let titleSourceRow = null;
  let seenSlideRow = existingSlides.length > 0;
  const candidateSlideRows = [];

  activeRows.forEach((row) => {
    const hasSlideModel = row.dataset.aueModel === 'carousel-item'
      || row.classList.contains('carousel__item');
    const isMultiColumn = row.children.length > 1;
    const hasSlideImage = Boolean(row.querySelector('picture, img'));

    if (hasSlideModel || isMultiColumn || hasSlideImage || seenSlideRow) {
      seenSlideRow = true;
      candidateSlideRows.push(row);
      return;
    }

    const matchedType = extractCarouselType(row);
    if (matchedType) {
      carouselType = matchedType;
      row.remove();
      return;
    }

    const matchedVideo = extractVideoSrc(row);
    if (matchedVideo) {
      videoSrc = matchedVideo;
      row.remove();
      return;
    }

    const hasTextOrHeading = row.textContent.trim().length > 0
      || Boolean(row.querySelector('h1, h2, h3, h4, h5, h6, p, span'));

    if (hasTextOrHeading) {
      titleSourceRow = row.querySelector('h1, h2, h3, h4, h5, h6, p, span').textContent.trim();
      return;
    }

    row.remove();
  });

  console.log({
    carouselType,
    videoSrc,
    titleSourceRow,
    candidateSlideRows,
  });
}
