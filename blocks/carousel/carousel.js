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

function ensureBackgroundVideo(block, videoSrc) {
  const resolvedSrc = (videoSrc || '').trim();
  let bgVideo = block.querySelector('.carousel-bg-video');

  if (!resolvedSrc) {
    bgVideo?.remove();
    return null;
  }

  if (!bgVideo) {
    bgVideo = document.createElement('video');
    bgVideo.className = 'carousel-bg-video';
    bgVideo.autoplay = true;
    bgVideo.muted = true;
    bgVideo.loop = true;
    bgVideo.playsInline = true;
    bgVideo.preload = 'metadata';
    block.prepend(bgVideo);
  }

  let source = bgVideo.querySelector('source');
  if (!source) {
    source = document.createElement('source');
    source.type = 'video/mp4';
    bgVideo.append(source);
  }

  if (source.getAttribute('src') !== resolvedSrc) {
    source.setAttribute('src', resolvedSrc);
    bgVideo.load();
  }

  return bgVideo;
}

export default function decorate(block) {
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
  const candidateSlideRows = [];

  // Separate parent carousel field rows from actual carousel-item child rows
  rawDirectChildren.forEach((row) => {
    const isItem = row.dataset.aueModel === 'carousel-item'
      || row.classList.contains('carousel__item');

    if (isItem) {
      candidateSlideRows.push(row);
      return;
    }

    const textVal = row.textContent.trim();
    const lowerVal = textVal.toLowerCase();

    // Style variant -> apply to parent carousel block
    if (lowerVal === 'default' || lowerVal === 'minimal') {
      block.classList.remove('carousel--default', 'carousel--minimal');
      block.classList.add(`carousel--${lowerVal}`);
      row.remove();
      return;
    }

    // Background video reference -> use for parent video
    const foundVideo = extractVideoSrc(row);
    if (foundVideo) {
      videoSrc = foundVideo;
      row.remove();
      return;
    }

    // Parent carousel title -> render as parent heading outside .carousel__inner
    if (
      textVal.length > 0
      || row.querySelector('h1, h2, h3, h4, h5, h6, p, span')
    ) {
      let titleEl = existingTitle;
      if (!titleEl) {
        titleEl = document.createElement('div');
        titleEl.className = 'carousel__title';
      }
      titleEl.textContent = '';
      titleEl.append(...row.childNodes);

      // Preserve any UE attributes from the parent row
      [...row.attributes].forEach((attr) => {
        if (
          attr.name.startsWith('data-aue-')
          || attr.name.startsWith('data-richtext-')
        ) {
          titleEl.setAttribute(attr.name, attr.value);
        }
      });

      row.remove();
      return;
    }

    // Empty parent metadata row
    row.remove();
  });

  const bgVideo = ensureBackgroundVideo(block, videoSrc);

  const activeTitle = block.querySelector(':scope > .carousel__title') || existingTitle;
  if (activeTitle) {
    if (bgVideo) {
      bgVideo.after(activeTitle);
    } else if (activeTitle.parentElement !== block) {
      block.prepend(activeTitle);
    }
  }

  let carouselInner = block.querySelector('.carousel__inner');
  if (!carouselInner) {
    carouselInner = document.createElement('div');
    carouselInner.classList.add('carousel__inner');
  }
  const anchorAfter = activeTitle || bgVideo;
  if (anchorAfter) {
    if (carouselInner.previousElementSibling !== anchorAfter) {
      anchorAfter.after(carouselInner);
    }
  } else if (carouselInner.parentElement !== block) {
    block.prepend(carouselInner);
  }

  const slides = [...new Set([...existingSlides, ...candidateSlideRows])];

  // 3. Transform slide rows in-place while preserving Universal Editor attributes
  slides.forEach((slide, i) => {
    slide.classList.add('carousel__item');
    slide.classList.toggle('carousel__item--active', i === 0);

    const columns = [...slide.children].filter(
      (child) => !child.classList.contains('carousel__item-content'),
    );

    if (columns.length > 0) {
      let contentContainer = slide.querySelector('.carousel__item-content');
      if (!contentContainer) {
        contentContainer = document.createElement('div');
        contentContainer.classList.add('carousel__item-content');
      }

      const collectedParagraphs = [];

      columns.forEach((col) => {
        const media = col.querySelector('picture, img, video');
        if (media) {
          col.classList.add('carousel__item-image');
          return;
        }

        const headings = col.querySelectorAll('h1, h2, h3, h4, h5, h6');
        headings.forEach((heading) => {
          heading.classList.add('carousel__item-title');
          contentContainer.append(heading);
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
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'carousel__item-cta';
          btn.textContent = (
            existingLink ? existingLink.textContent : p.textContent
          ).trim();
          if (existingLink?.href) {
            btn.dataset.href = existingLink.href;
          }
          p.remove();
          contentContainer.append(btn);
        } else {
          p.classList.add('carousel__item-desc');
          contentContainer.append(p);
        }
      });

      if (contentContainer.children.length > 0) {
        slide.append(contentContainer);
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
          const hasEditorAttr = [...child.attributes].some(
            (attr) => attr.name.startsWith('data-aue-')
              || attr.name.startsWith('data-richtext-'),
          );
          if (!hasEditorAttr) {
            child.remove();
          } else {
            child.classList.add('carousel__item-col--empty');
            child.hidden = true;
          }
        }
      });
    }

    carouselInner.append(slide);
  });

  // 4. Inject or reuse Navigation Controls & Dots
  let leftBtn = block.querySelector('.carousel__control--left');
  if (!leftBtn) {
    leftBtn = document.createElement('button');
    leftBtn.type = 'button';
    leftBtn.classList.add('carousel__control', 'carousel__control--left');
    leftBtn.setAttribute('aria-label', 'Previous slide');
    leftBtn.textContent = '‹';
    block.append(leftBtn);
  }

  let rightBtn = block.querySelector('.carousel__control--right');
  if (!rightBtn) {
    rightBtn = document.createElement('button');
    rightBtn.type = 'button';
    rightBtn.classList.add('carousel__control', 'carousel__control--right');
    rightBtn.setAttribute('aria-label', 'Next slide');
    rightBtn.textContent = '›';
    block.append(rightBtn);
  }

  let dots = block.querySelector('.carousel__dots');
  if (!dots) {
    dots = document.createElement('div');
    dots.classList.add('carousel__dots');
    block.append(dots);
  }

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

  const showControls = slides.length > 1;
  leftBtn.hidden = !showControls;
  rightBtn.hidden = !showControls;
  dots.hidden = !showControls;

  // 5. Interactive State & Controls
  let currentIndex = 0;
  const items = [...carouselInner.querySelectorAll('.carousel__item')];
  const dotBtns = [...dots.querySelectorAll('.carousel__dot')];

  function stopTimer() {
    if (block.dataset.carouselTimerId) {
      clearInterval(Number(block.dataset.carouselTimerId));
      delete block.dataset.carouselTimerId;
    }
  }

  function goToSlide(index) {
    if (items.length === 0) return;
    items[currentIndex]?.classList.remove('carousel__item--active');
    dotBtns[currentIndex]?.classList.remove('carousel__dot--active');

    currentIndex = ((index % items.length) + items.length) % items.length;

    items[currentIndex]?.classList.add('carousel__item--active');
    dotBtns[currentIndex]?.classList.add('carousel__dot--active');
  }

  function startTimer() {
    if (items.length <= 1) return;
    stopTimer();
    const id = window.setInterval(() => goToSlide(currentIndex + 1), 5000);
    block.dataset.carouselTimerId = String(id);
  }

  const freshLeftBtn = leftBtn.cloneNode(true);
  const freshRightBtn = rightBtn.cloneNode(true);
  leftBtn.replaceWith(freshLeftBtn);
  rightBtn.replaceWith(freshRightBtn);

  freshLeftBtn.addEventListener('click', () => {
    goToSlide(currentIndex - 1);
    startTimer();
  });
  freshRightBtn.addEventListener('click', () => {
    goToSlide(currentIndex + 1);
    startTimer();
  });

  dotBtns.forEach((dot, i) => {
    dot.addEventListener('click', () => {
      goToSlide(i);
      startTimer();
    });
  });

  stopTimer();
  startTimer();

  if (!block.dataset.carouselEventsBound) {
    block.addEventListener('mouseenter', stopTimer);
    block.addEventListener('mouseleave', startTimer);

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

  block.classList.add('carousel-initialized');
}
