const DEFAULT_FALLBACK_VIDEO = '/assets/updatedherovideo.mp4';
const DEFAULT_URL = 'https://author-p127270-e1713202.adobeaemcloud.com/';
const AUTO_SLIDE_ENABLED = true;
const AUTO_SLIDE_INTERVAL_MS = 5000;
const CAROUSEL_TYPES = ['default', 'minimal', 'hero'];

function isAuthoringEnv(block) {
  return Boolean(
    block.closest('[data-aue-resource], [data-aue-type], [data-aue-model]')
    || document.documentElement.classList.contains('adobe-ue-edit')
    || document.body.classList.contains('adobe-ue-edit'),
  );
}

function isLocalEnvironment() {
  return ['localhost', '127.0.0.1'].includes(window.location.hostname);
}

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

function resolveVideoCandidate(candidate) {
  const trimmed = (candidate || '').trim();
  if (!trimmed) return '';

  const isLocal = isLocalEnvironment();

  try {
    const base = DEFAULT_URL || window.location.origin;
    const parsed = new URL(trimmed, base);

    if (parsed.pathname.startsWith('/content/dam/')) {
      // On localhost without a /content/dam proxy, point to DEFAULT_URL or fallback
      // so the browser does not request /content/dam/... from localhost:3000 (404).
      if (isLocal) {
        return DEFAULT_URL
          ? new URL(`${parsed.pathname}${parsed.search}`, DEFAULT_URL).href
          : (DEFAULT_FALLBACK_VIDEO || '');
      }

      if (parsed.hostname.includes('adobeaemcloud.com')) {
        return `${parsed.pathname}${parsed.search}`;
      }

      return parsed.href;
    }

    return parsed.href;
  } catch {
    if (isLocal && trimmed.startsWith('/content/dam/')) {
      return DEFAULT_URL
        ? `${DEFAULT_URL.replace(/\/+$/, '')}${trimmed}`
        : (DEFAULT_FALLBACK_VIDEO || '');
    }
    return trimmed;
  }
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
  return resolveVideoCandidate(candidate);
}

function ensureBackgroundVideo(block, videoSrc, isAuthor) {
  const resolvedSrc = (videoSrc || '').trim();
  let bgVideo = block.querySelector(':scope > .carousel-bg-video');

  if (!resolvedSrc) {
    bgVideo?.remove();
    return null;
  }

  let srcChanged = false;

  if (!bgVideo) {
    bgVideo = document.createElement('video');
    bgVideo.className = 'carousel-bg-video';
    bgVideo.autoplay = true;
    bgVideo.muted = true;
    bgVideo.defaultMuted = true;
    bgVideo.loop = true;
    bgVideo.playsInline = true;
    bgVideo.preload = isAuthor ? 'none' : 'metadata';
    bgVideo.setAttribute('autoplay', '');
    bgVideo.setAttribute('muted', '');
    bgVideo.setAttribute('loop', '');
    bgVideo.setAttribute('playsinline', '');
    block.prepend(bgVideo);
    srcChanged = true;
  } else {
    bgVideo.muted = true;
    bgVideo.defaultMuted = true;
    bgVideo.setAttribute('muted', '');
  }

  let source = bgVideo.querySelector('source');
  if (!source) {
    source = document.createElement('source');
    source.type = 'video/mp4';
    bgVideo.append(source);
    srcChanged = true;
  }

  if (!source.dataset.fallbackBound) {
    source.dataset.fallbackBound = 'true';
    source.addEventListener('error', () => {
      if (source.dataset.fallbackAttempted === 'true') {
        bgVideo.remove();
        return;
      }

      const currentSrc = source.getAttribute('src') || '';
      const isLocal = isLocalEnvironment();

      // If author AEM URL fails on localhost or in browser, try DEFAULT_FALLBACK_VIDEO once
      if (
        DEFAULT_FALLBACK_VIDEO
        && !isLocal
        && currentSrc !== DEFAULT_FALLBACK_VIDEO
        && !currentSrc.endsWith(DEFAULT_FALLBACK_VIDEO)
      ) {
        source.dataset.fallbackAttempted = 'true';
        source.setAttribute('src', DEFAULT_FALLBACK_VIDEO);
        bgVideo.load();
        bgVideo.play().catch(() => {});
      } else {
        source.dataset.fallbackAttempted = 'true';
        bgVideo.remove();
      }
    });
  }

  if (source.getAttribute('src') !== resolvedSrc) {
    delete source.dataset.fallbackAttempted;
    source.setAttribute('src', resolvedSrc);
    if (!isAuthor) {
      bgVideo.load();
    }
    srcChanged = true;
  }

  if (!isAuthor && (srcChanged || bgVideo.paused)) {
    bgVideo.play().catch(() => {});
  }

  return bgVideo;
}

function isSlideEmpty(slide) {
  const hasMedia = Boolean(slide.querySelector('picture, img, video, svg'));
  const hasText = slide.textContent.trim().length > 0;
  return !hasMedia && !hasText;
}

function placeAfterIfNeeded(target, anchor) {
  if (!target || !anchor || target === anchor) return;
  if (anchor.nextElementSibling !== target) {
    anchor.after(target);
  }
}

function prependIfNeeded(target, container) {
  if (!target || !container) return;
  if (container.firstElementChild !== target) {
    container.prepend(target);
  }
}

export default function decorate(block) {
  if (block.dataset.carouselDecorating === 'true') return;
  block.dataset.carouselDecorating = 'true';

  try {
    const isAuthor = isAuthoringEnv(block);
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
    let titleSourceRow = '';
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
        titleSourceRow = row.innerHTML.trim();
        row.remove();
        return;
      }

      if (!hasEditorAttrs(row)) {
        row.remove();
      }
    });

    // 1. Apply carouselType variant modifier only when changed
    CAROUSEL_TYPES.forEach((type) => {
      const targetClass = `carousel--${type}`;
      const shouldHave = carouselType === type;
      if (block.classList.contains(targetClass) !== shouldHave) {
        block.classList.toggle(targetClass, shouldHave);
      }
    });

    // 2. Render background video from videoSrc
    const bgVideo = ensureBackgroundVideo(block, videoSrc, isAuthor);

    // 3. Render parent title from titleSourceRow without redundant innerHTML writes
    let activeTitle = existingTitle;
    if (titleSourceRow) {
      if (!activeTitle) {
        activeTitle = document.createElement('div');
        activeTitle.classList.add('carousel__title');
      }
      if (activeTitle.innerHTML !== titleSourceRow) {
        activeTitle.innerHTML = titleSourceRow;
      }
    } else if (!existingSlides.length && !candidateSlideRows.length) {
      activeTitle?.remove();
      activeTitle = null;
    }

    if (activeTitle) {
      if (bgVideo) {
        placeAfterIfNeeded(activeTitle, bgVideo);
      } else {
        prependIfNeeded(activeTitle, block);
      }
    }

    // 4. Create/position .carousel__inner and decorate candidateSlideRows
    let carouselInner = block.querySelector(':scope > .carousel__inner');
    if (!carouselInner) {
      carouselInner = document.createElement('div');
      carouselInner.classList.add('carousel__inner');
    }

    const anchorAfter = activeTitle || bgVideo;
    if (anchorAfter) {
      placeAfterIfNeeded(carouselInner, anchorAfter);
    } else {
      prependIfNeeded(carouselInner, block);
    }

    const allSlides = [...new Set([...existingSlides, ...candidateSlideRows])];
    const nonEmptySlides = allSlides.filter((slide) => !isSlideEmpty(slide));
    const slides = nonEmptySlides.length > 0 ? nonEmptySlides : allSlides;

    allSlides.forEach((slide) => {
      if (!slides.includes(slide)) {
        slide.remove();
      }
    });

    slides.forEach((slide, i) => {
      if (!slide.classList.contains('carousel__item')) {
        slide.classList.add('carousel__item');
      }
      const shouldBeActive = i === 0;
      if (slide.classList.contains('carousel__item--active') !== shouldBeActive) {
        slide.classList.toggle('carousel__item--active', shouldBeActive);
      }

      const columns = [...slide.children].filter(
        (child) => !child.classList.contains('carousel__item-content'),
      );

      if (columns.length > 0) {
        let contentContainer = slide.querySelector(':scope > .carousel__item-content');
        if (!contentContainer) {
          contentContainer = document.createElement('div');
          contentContainer.classList.add('carousel__item-content');
        }

        const collectedParagraphs = [];

        columns.forEach((col) => {
          const media = col.querySelector('picture, img, video');
          if (media) {
            if (!col.classList.contains('carousel__item-image')) {
              col.classList.add('carousel__item-image');
            }
            return;
          }

          const headings = col.querySelectorAll('h1, h2, h3, h4, h5, h6');
          headings.forEach((heading) => {
            if (!heading.classList.contains('carousel__item-title')) {
              heading.classList.add('carousel__item-title');
            }
            if (heading.parentElement !== contentContainer) {
              contentContainer.append(heading);
            }
          });

          const paragraphs = [...col.querySelectorAll('p')].filter(
            (p) => !p.querySelector('picture, img, video'),
          );
          collectedParagraphs.push(...paragraphs);
        });

        collectedParagraphs.forEach((p, idx) => {
          const isLastCta = collectedParagraphs.length > 1
            && idx === collectedParagraphs.length - 1;

          if (isLastCta) {
            const existingLink = p.querySelector('a');
            const label = (existingLink ? existingLink.textContent : p.textContent).trim();
            let btn = contentContainer.querySelector(':scope > .carousel__item-cta');
            if (!btn) {
              btn = document.createElement('button');
              btn.type = 'button';
              btn.className = 'carousel__item-cta';
              contentContainer.append(btn);
            }
            if (btn.textContent !== label) {
              btn.textContent = label;
            }
            if (existingLink?.href && btn.dataset.href !== existingLink.href) {
              btn.dataset.href = existingLink.href;
            }
            p.remove();
          } else {
            if (!p.classList.contains('carousel__item-desc')) {
              p.classList.add('carousel__item-desc');
            }
            if (p.parentElement !== contentContainer) {
              contentContainer.append(p);
            }
          }
        });

        if (contentContainer.children.length > 0) {
          if (contentContainer.parentElement !== slide) {
            slide.append(contentContainer);
          }
        } else {
          contentContainer.remove();
        }

        [...slide.children].forEach((child) => {
          if (
            child === contentContainer
            || child.classList.contains('carousel__item-image')
          ) {
            return;
          }
          const hasRemainingContent = child.textContent.trim().length > 0
            || child.querySelector(
              'picture, img, video, h1, h2, h3, h4, h5, h6, a, button, p',
            );
          if (!hasRemainingContent) {
            if (!hasEditorAttrs(child)) {
              child.remove();
            } else {
              if (!child.classList.contains('carousel__item-col--empty')) {
                child.classList.add('carousel__item-col--empty');
              }
              child.hidden = true;
            }
          }
        });
      }

      if (carouselInner.children[i] !== slide) {
        carouselInner.append(slide);
      }
    });

    // 5. Navigation controls & pagination dots
    let leftBtn = block.querySelector(':scope > .carousel__control--left');
    if (!leftBtn) {
      leftBtn = document.createElement('button');
      leftBtn.type = 'button';
      leftBtn.classList.add('carousel__control', 'carousel__control--left');
      leftBtn.setAttribute('aria-label', 'Previous slide');
      leftBtn.textContent = '‹';
      block.append(leftBtn);
    }

    let rightBtn = block.querySelector(':scope > .carousel__control--right');
    if (!rightBtn) {
      rightBtn = document.createElement('button');
      rightBtn.type = 'button';
      rightBtn.classList.add('carousel__control', 'carousel__control--right');
      rightBtn.setAttribute('aria-label', 'Next slide');
      rightBtn.textContent = '›';
      block.append(rightBtn);
    }

    let dots = block.querySelector(':scope > .carousel__dots');
    if (!dots) {
      dots = document.createElement('div');
      dots.classList.add('carousel__dots');
      block.append(dots);
    }

    if (dots.children.length !== slides.length) {
      dots.textContent = '';
      slides.forEach((_, i) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.classList.add('carousel__dot');
        if (i === 0) dot.classList.add('carousel__dot--active');
        dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
        dot.dataset.index = String(i);
        dots.append(dot);
      });
    }

    const showControls = slides.length > 1;
    leftBtn.hidden = !showControls;
    rightBtn.hidden = !showControls;
    dots.hidden = !showControls;

    // 6. Slide navigation state, controls & auto-slide timer
    // 6. Slide navigation state, controls & auto-slide timer
    let currentIndex = 0;
    const items = [...carouselInner.querySelectorAll(':scope > .carousel__item')];
    const dotBtns = [...dots.querySelectorAll(':scope > .carousel__dot')];

    const stopTimer = () => {
      if (block.dataset.carouselTimerId) {
        window.clearInterval(Number(block.dataset.carouselTimerId));
        delete block.dataset.carouselTimerId;
      }
    };

    const goToSlide = (index) => {
      if (items.length === 0) return;
      items[currentIndex]?.classList.remove('carousel__item--active');
      dotBtns[currentIndex]?.classList.remove('carousel__dot--active');

      currentIndex = ((index % items.length) + items.length) % items.length;

      items[currentIndex]?.classList.add('carousel__item--active');
      dotBtns[currentIndex]?.classList.add('carousel__dot--active');
    };

    const startTimer = () => {
      stopTimer();
      if (!AUTO_SLIDE_ENABLED || isAuthor || items.length <= 1) return;
      const id = window.setInterval(() => goToSlide(currentIndex + 1), AUTO_SLIDE_INTERVAL_MS);
      block.dataset.carouselTimerId = String(id);
    };

    leftBtn.onclick = () => {
      goToSlide(currentIndex - 1);
      startTimer();
    };

    rightBtn.onclick = () => {
      goToSlide(currentIndex + 1);
      startTimer();
    };

    dotBtns.forEach((dot, i) => {
      dot.onclick = () => {
        goToSlide(i);
        startTimer();
      };
    });

    stopTimer();
    startTimer();

    if (!block.dataset.carouselEventsBound) {
      block.addEventListener('mouseenter', stopTimer);
      block.addEventListener('mouseleave', startTimer);
      block.addEventListener('focusin', stopTimer);
      block.addEventListener('focusout', startTimer);

      block.setAttribute('tabindex', '0');
      block.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') {
          goToSlide(currentIndex - 1);
          startTimer();
        }
        if (e.key === 'ArrowRight') {
          goToSlide(currentIndex + 1);
          startTimer();
        }
      });

      block.dataset.carouselEventsBound = 'true';
    }

    if (!block.classList.contains('carousel-initialized')) {
      block.classList.add('carousel-initialized');
    }
  } finally {
    delete block.dataset.carouselDecorating;
  }
}
