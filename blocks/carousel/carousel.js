function ensureBackgroundVideo(block) {
  let bgVideo = block.querySelector('.carousel-bg-video');
  if (bgVideo) return bgVideo;

  bgVideo = document.createElement('video');
  bgVideo.className = 'carousel-bg-video';
  bgVideo.autoplay = true;
  bgVideo.muted = true;
  bgVideo.loop = true;
  bgVideo.playsInline = true;
  bgVideo.preload = 'metadata';

  const source = document.createElement('source');
  source.src = '/assets/updatedherovideo.mp4';
  source.type = 'video/mp4';

  bgVideo.append(source);
  block.prepend(bgVideo);
  return bgVideo;
}

export default function decorate(block) {
  const bgVideo = ensureBackgroundVideo(block);

  // 1. Locate or create the structural inner container safely
  let carouselInner = block.querySelector('.carousel__inner');
  if (!carouselInner) {
    carouselInner = document.createElement('div');
    carouselInner.classList.add('carousel__inner');
    bgVideo.after(carouselInner);
  }

  // 2. Collect candidate rows (exclude bg video, inner wrapper, controls, and dots)
  const existingSlides = [...carouselInner.querySelectorAll('.carousel__item')];
  const candidateRows = [...block.children].filter(
    (child) => child !== bgVideo
      && child !== carouselInner
      && !child.classList.contains('carousel__control')
      && !child.classList.contains('carousel__dots'),
  );

  // Separate parent carousel field rows from actual slide item rows
  const slideRows = [];
  const metaRows = [];

  candidateRows.forEach((row) => {
    const hasMedia = Boolean(row.querySelector('picture, img, video'));

    if (hasMedia || row.classList.contains('carousel__item') || slideRows.length > 0) {
      slideRows.push(row);
    } else {
      metaRows.push(row);
    }
  });

  // Extract optional style variant from parent rows if present, then remove meta rows
  metaRows.forEach((metaRow) => {
    const val = metaRow.textContent.trim().toLowerCase();
    if (val === 'minimal' || val === 'default') {
      block.classList.add(`carousel--${val}`);
    }
    metaRow.remove();
  });

  const slides = slideRows.length > 0 ? slideRows : existingSlides;

  // Remove stale slide nodes if slides were deleted in the editor
  existingSlides.forEach((oldSlide) => {
    if (!slides.includes(oldSlide)) {
      oldSlide.remove();
    }
  });

  const descClasses = [
    'carousel__item-title',
    'carousel__item-desc',
  ];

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
          btn.textContent = (existingLink ? existingLink.textContent : p.textContent).trim();
          if (existingLink?.href) {
            btn.dataset.href = existingLink.href;
          }
          p.remove();
          contentContainer.append(btn);
        } else {
          p.classList.add(descClasses[idx % descClasses.length]);
          contentContainer.append(p);
        }
      });

      if (contentContainer.children.length > 0) {
        slide.append(contentContainer);
      } else {
        contentContainer.remove();
      }

      // Clean up or hide leftover empty non-media column cells after moving content
      [...slide.children].forEach((child) => {
        if (child === contentContainer || child.classList.contains('carousel__item-image')) {
          return;
        }
        const hasRemainingContent = child.textContent.trim().length > 0
          || child.querySelector('picture, img, video, h1, h2, h3, h4, h5, h6, a, button, p');
        if (!hasRemainingContent) {
          const hasEditorAttr = [...child.attributes].some(
            (attr) => attr.name.startsWith('data-aue-') || attr.name.startsWith('data-richtext-'),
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

  function goToSlide(index) {
    if (items.length === 0) return;
    items[currentIndex]?.classList.remove('carousel__item--active');
    dotBtns[currentIndex]?.classList.remove('carousel__dot--active');

    currentIndex = ((index % items.length) + items.length) % items.length;

    items[currentIndex]?.classList.add('carousel__item--active');
    dotBtns[currentIndex]?.classList.add('carousel__dot--active');
  }

  const freshLeftBtn = leftBtn.cloneNode(true);
  const freshRightBtn = rightBtn.cloneNode(true);
  leftBtn.replaceWith(freshLeftBtn);
  rightBtn.replaceWith(freshRightBtn);

  freshLeftBtn.addEventListener('click', () => goToSlide(currentIndex - 1));
  freshRightBtn.addEventListener('click', () => goToSlide(currentIndex + 1));

  dotBtns.forEach((dot, i) => {
    dot.addEventListener('click', () => goToSlide(i));
  });

  if (block.dataset.carouselTimerId) {
    clearInterval(Number(block.dataset.carouselTimerId));
    delete block.dataset.carouselTimerId;
  }

  function startTimer() {
    if (items.length <= 1) return;
    if (block.dataset.carouselTimerId) {
      clearInterval(Number(block.dataset.carouselTimerId));
    }
    const id = window.setInterval(() => goToSlide(currentIndex + 1), 5000);
    block.dataset.carouselTimerId = String(id);
  }

  function stopTimer() {
    if (block.dataset.carouselTimerId) {
      clearInterval(Number(block.dataset.carouselTimerId));
      delete block.dataset.carouselTimerId;
    }
  }

  startTimer();

  if (!block.dataset.carouselEventsBound) {
    block.addEventListener('mouseenter', stopTimer);
    block.addEventListener('mouseleave', startTimer);

    block.setAttribute('tabindex', '0');
    block.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') goToSlide(currentIndex - 1);
      if (e.key === 'ArrowRight') goToSlide(currentIndex + 1);
    });

    block.dataset.carouselEventsBound = 'true';
  }

  block.classList.add('carousel-initialized');
}