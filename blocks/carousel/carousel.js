import { decorateIcons } from '../../scripts/aem.js';

const DEFAULT_FALLBACK_VIDEO = '/assets/updatedherovideo.mp4';
const AUTO_SLIDE_ENABLED = true;
const AUTO_SLIDE_INTERVAL_MS = 5000;

const isEditor = () => document.documentElement.classList.contains('adobe-ue-edit');

function hasEditorAttr(el) {
  return [...el.attributes].some(
    (attr) => attr.name.startsWith('data-aue-')
      || attr.name.startsWith('data-richtext-'),
  );
}

function isUrlOrPath(value = '') {
  const trimmed = value.trim();
  return (
    trimmed.startsWith('/')
    || trimmed.startsWith('./')
    || trimmed.startsWith('../')
    || trimmed.startsWith('#')
    || trimmed.startsWith('http://')
    || trimmed.startsWith('https://')
    || trimmed.startsWith('mailto:')
    || trimmed.startsWith('tel:')
  );
}

function extractVideoSrc(row) {
  if (!row) return '';
  const anchor = row.querySelector('a[href]');
  if (anchor?.getAttribute('href')) return anchor.getAttribute('href').trim();

  const videoEl = row.querySelector('video[src], video source[src]');
  const srcAttr = videoEl?.getAttribute('src');
  if (srcAttr) return srcAttr.trim();

  const text = row.textContent.trim();
  return text.startsWith('/') || text.startsWith('http') ? text : '';
}

function extractCtaFromNodes(nodes) {
  let ctaText = '';
  let ctaLink = '';
  const consumedNodes = new Set();
  const remainingNodes = [];

  nodes.forEach((node) => {
    const anchor = node.matches?.('a[href]') ? node : node.querySelector?.('a[href]');
    const rawText = (node.textContent || '').trim();

    if (anchor) {
      const href = (anchor.getAttribute('href') || '').trim();
      const linkLabel = (anchor.textContent || '').trim();
      if (href && !ctaLink) ctaLink = href;
      if (linkLabel && !ctaText) ctaText = linkLabel;
      consumedNodes.add(node);
      return;
    }

    if (rawText && isUrlOrPath(rawText) && !ctaLink) {
      ctaLink = rawText;
      consumedNodes.add(node);
    }
  });

  nodes.forEach((node) => {
    if (consumedNodes.has(node)) return;
    const rawText = (node.textContent || '').trim();
    if (rawText && !ctaText && nodes.length > 1 && node === nodes[nodes.length - 1]) {
      ctaText = rawText;
      consumedNodes.add(node);
      return;
    }
    remainingNodes.push(node);
  });

  // Fallback if ctaLink was found and a preceding text node holds the label
  if (ctaLink && !ctaText && remainingNodes.length > 0) {
    const lastRemaining = remainingNodes[remainingNodes.length - 1];
    const candidateLabel = (lastRemaining.textContent || '').trim();
    if (candidateLabel && candidateLabel.length <= 60 && !isUrlOrPath(candidateLabel)) {
      ctaText = candidateLabel;
      consumedNodes.add(lastRemaining);
      remainingNodes.pop();
    }
  }

  return {
    ctaText,
    ctaLink,
    consumedNodes,
    remainingNodes,
  };
}

function renderCtaElement(contentContainer, { ctaText, ctaLink }) {
  const existingCta = contentContainer.querySelector(':scope > .carousel__item-cta');
  const label = (ctaText || ctaLink || '').trim();

  if (!label && !ctaLink) {
    existingCta?.remove();
    return null;
  }

  let ctaEl = existingCta;
  const desiredTag = ctaLink ? 'A' : 'BUTTON';

  if (!ctaEl || ctaEl.tagName !== desiredTag) {
    existingCta?.remove();
    ctaEl = document.createElement(desiredTag.toLowerCase());
    ctaEl.className = 'carousel__item-cta button';
    if (!ctaLink) {
      ctaEl.type = 'button';
    }
    contentContainer.append(ctaEl);
  }

  if (ctaLink && ctaEl.getAttribute('href') !== ctaLink) {
    ctaEl.setAttribute('href', ctaLink);
  }

  if (ctaEl.textContent !== label) {
    ctaEl.textContent = label;
  }

  if (ctaEl.parentElement !== contentContainer) {
    contentContainer.append(ctaEl);
  }

  return ctaEl;
}

function ensureBackgroundVideo(block, videoSrc) {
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
    bgVideo.preload = 'metadata';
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
      const currentSrc = source.getAttribute('src');
      if (
        DEFAULT_FALLBACK_VIDEO
        && currentSrc !== DEFAULT_FALLBACK_VIDEO
        && !currentSrc?.endsWith(DEFAULT_FALLBACK_VIDEO)
      ) {
        source.setAttribute('src', DEFAULT_FALLBACK_VIDEO);
        bgVideo.load();
        bgVideo.play().catch(() => {});
      } else {
        bgVideo.remove();
      }
    });
  }

  if (source.getAttribute('src') !== resolvedSrc) {
    source.setAttribute('src', resolvedSrc);
    bgVideo.load();
    srcChanged = true;
  }

  if (srcChanged || bgVideo.paused) {
    bgVideo.play().catch(() => {});
  }

  return bgVideo;
}

export default function decorate(block) {
  if (block.dataset.carouselDecorating === 'true') return;
  block.dataset.carouselDecorating = 'true';

  let currentIndex = 0;
  let items = [];
  let dotBtns = [];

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
    // No autoplay inside the Universal Editor (avoids constant re-layout)
    if (!AUTO_SLIDE_ENABLED || isEditor() || items.length <= 1) return;
    const id = window.setInterval(
      () => goToSlide(currentIndex + 1),
      AUTO_SLIDE_INTERVAL_MS,
    );
    block.dataset.carouselTimerId = String(id);
  };

  try {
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

    let videoSrc = '';
    let seenSlideRow = existingSlides.length > 0;
    const candidateSlideRows = [];

    rawDirectChildren.forEach((row) => {
      const hasSlideModel = row.classList.contains('carousel__item');
      const isMultiColumn = row.children.length > 1;
      const hasSlideImage = Boolean(row.querySelector('picture, img'));
      // A row carrying Universal Editor item instrumentation is always a slide,
      // even when it is still empty (just added with the "+" button).
      const isEditorItem = row.hasAttribute('data-aue-resource')
        || row.getAttribute('data-aue-type') === 'component';

      if (
        hasSlideModel
        || isMultiColumn
        || hasSlideImage
        || isEditorItem
        || seenSlideRow
      ) {
        seenSlideRow = true;
        candidateSlideRows.push(row);
        return;
      }

      const textVal = row.textContent.trim();
      const lowerVal = textVal.toLowerCase();

      if (lowerVal === 'default' || lowerVal === 'hero' || lowerVal === 'single' || lowerVal === 'multi') {
        block.classList.remove('carousel--default', 'carousel--hero', 'carousel--single', 'carousel--multi');
        block.classList.add(`carousel--${lowerVal}`);
        row.remove();
        return;
      }

      const foundVideo = extractVideoSrc(row);
      if (foundVideo) {
        videoSrc = foundVideo;
        row.remove();
        return;
      }

      if (
        textVal.length > 0
        || row.querySelector('h1, h2, h3, h4, h5, h6, p, span')
      ) {
        let titleEl = existingTitle;
        if (!titleEl) {
          titleEl = document.createElement('div');
          titleEl.classList.add('carousel__title');
        }
        const nextHtml = [...row.childNodes]
          .map((n) => n.outerHTML || n.textContent)
          .join('');
        if (titleEl.innerHTML !== nextHtml) {
          titleEl.textContent = '';
          titleEl.append(...row.childNodes);
        }
        row.remove();
        return;
      }

      row.remove();
    });

    const bgVideo = ensureBackgroundVideo(block, videoSrc);

    const activeTitle = block.querySelector(':scope > .carousel__title') || existingTitle;
    if (activeTitle) {
      if (bgVideo) {
        if (bgVideo.nextElementSibling !== activeTitle) {
          bgVideo.after(activeTitle);
        }
      } else if (activeTitle.parentElement !== block) {
        block.prepend(activeTitle);
      }
    }

    let carouselInner = block.querySelector(':scope > .carousel__inner');
    if (!carouselInner) {
      carouselInner = document.createElement('div');
      carouselInner.classList.add('carousel__inner');
    }

    const anchorAfter = activeTitle || bgVideo;
    if (anchorAfter) {
      if (anchorAfter.nextElementSibling !== carouselInner) {
        anchorAfter.after(carouselInner);
      }
    } else if (carouselInner.parentElement !== block) {
      block.prepend(carouselInner);
    }

    // Keep every slide, including empty ones, so the Content Tree stays in sync.
    const slides = [...new Set([...existingSlides, ...candidateSlideRows])];

    slides.forEach((slide, i) => {
      if (!slide.classList.contains('carousel__item')) {
        slide.classList.add('carousel__item');
      }
      const shouldBeActive = i === 0;
      if (
        slide.classList.contains('carousel__item--active') !== shouldBeActive
      ) {
        slide.classList.toggle('carousel__item--active', shouldBeActive);
      }

      const columns = [...slide.children].filter(
        (child) => !child.classList.contains('carousel__item-content'),
      );

      if (columns.length > 0) {
        let contentContainer = slide.querySelector(
          ':scope > .carousel__item-content',
        );
        if (!contentContainer) {
          contentContainer = document.createElement('div');
          contentContainer.classList.add('carousel__item-content');
        }

        const candidateTextNodes = [];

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

          if (paragraphs.length > 0) {
            candidateTextNodes.push(...paragraphs);
          } else if (col.textContent.trim().length > 0) {
            candidateTextNodes.push(col);
          }
        });

        const {
          ctaText,
          ctaLink,
          consumedNodes,
          remainingNodes,
        } = extractCtaFromNodes(candidateTextNodes);

        consumedNodes.forEach((node) => {
          if (node.tagName === 'P' || node.tagName === 'A') {
            node.remove();
          } else {
            node.textContent = '';
          }
        });

        remainingNodes.forEach((node) => {
          if (node.tagName === 'P') {
            if (!node.classList.contains('carousel__item-desc')) {
              node.classList.add('carousel__item-desc');
            }
            if (node.parentElement !== contentContainer) {
              contentContainer.append(node);
            }
          } else if (node.textContent.trim().length > 0) {
            const descP = document.createElement('p');
            descP.className = 'carousel__item-desc';
            descP.textContent = node.textContent.trim();
            contentContainer.append(descP);
            node.textContent = '';
          }
        });

        renderCtaElement(contentContainer, { ctaText, ctaLink });

        if (contentContainer.children.length > 0) {
          if (contentContainer.parentElement !== slide) {
            slide.append(contentContainer);
          }
        } else {
          contentContainer.remove();
        }

        // Clean up leftover empty cells, but keep (hide) ones the editor tracks.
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
            if (hasEditorAttr(child)) {
              child.classList.add('carousel__item-col--empty');
              child.hidden = true;
            } else {
              child.remove();
            }
          }
        });
      }

      if (carouselInner.children[i] !== slide) {
        carouselInner.append(slide);
      }
    });

    let leftBtn = block.querySelector(':scope > .carousel__control--left');
    if (!leftBtn) {
      leftBtn = document.createElement('button');
      leftBtn.type = 'button';
      leftBtn.classList.add('carousel__control', 'carousel__control--left');
      leftBtn.setAttribute('aria-label', 'Previous slide');

      const leftIcon = document.createElement('span');
      leftIcon.className = 'icon icon-left_arrow';
      leftBtn.append(leftIcon);

      decorateIcons(leftBtn);
      block.append(leftBtn);
    }

    let rightBtn = block.querySelector(':scope > .carousel__control--right');
    if (!rightBtn) {
      rightBtn = document.createElement('button');
      rightBtn.type = 'button';
      rightBtn.classList.add('carousel__control', 'carousel__control--right');
      rightBtn.setAttribute('aria-label', 'Next slide');

      const rightIcon = document.createElement('span');
      rightIcon.className = 'icon icon-right_arrow';
      rightBtn.append(rightIcon);

      decorateIcons(rightBtn);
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

    items = [...carouselInner.querySelectorAll(':scope > .carousel__item')];
    dotBtns = [...dots.querySelectorAll(':scope > .carousel__dot')];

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
  } finally {
    delete block.dataset.carouselDecorating;
  }
}
