import {
  loadHeader,
  loadFooter,
  decorateIcons,
  decorateSections,
  decorateBlocks,
  decorateTemplateAndTheme,
  waitForFirstImage,
  loadSection,
  loadSections,
  loadCSS,
} from './aem.js';

const AEM_VIDEO_ORIGIN = (
  window.hlx?.aemVideoOrigin
  || window.hlx?.aemAssetOrigin
  || document.querySelector('meta[name="aem-publish-url"]')?.content
  || 'https://publish-p127270-e1713202.adobeaemcloud.com'
).replace(/\/$/, '');

function resolveAssetUrl(rawUrl) {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';

  // Keep EDS media-bus images on the active site origin
  if (trimmed.includes('/media_') || /^\/?en\/media_/i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed, window.location.origin);
      return `${window.location.origin}${parsed.pathname}${parsed.search}`;
    } catch {
      return trimmed;
    }
  }

  const normalized = trimmed.replace(/^https?:\/\/localhost:\d+/i, '');
  const path = normalized.startsWith('/') ? normalized : `/${normalized}`;

  // Route DAM video paths to AEM Cloud instead of local EDS dev server
  if (/^\/content\/dam\//i.test(path) && /\.(mp4|webm|ogg)(\?|#|$)/i.test(path)) {
    return `${AEM_VIDEO_ORIGIN}${path}`;
  }

  if (/^https?:\/\//i.test(normalized)) return normalized;
  return `${window.location.origin}${path}`;
}

/**
- Moves all the attributes from a given element to another given element.
- @param {Element} from the element to copy attributes from
- @param {Element} to the element to copy attributes to
 */
export function moveAttributes(from, to, attributes) {
  if (!attributes) {
    // eslint-disable-next-line no-param-reassign
    attributes = [...from.attributes].map(({ nodeName }) => nodeName);
  }
  attributes.forEach((attr) => {
    const value = from.getAttribute(attr);
    if (value) {
      to?.setAttribute(attr, value);
      from.removeAttribute(attr);
    }
  });
}

function redirectRootToEnglish() {
  const { pathname, search, hash } = window.location;
  if (pathname === '/' || pathname === '' || pathname.toLowerCase() === '/en') {
    window.location.replace(`/en/${search}${hash}`);
    return true;
  }
  return false;
}

/**
- Move instrumentation attributes from a given element to another given element.
- @param {Element} from the element to copy attributes from
- @param {Element} to the element to copy attributes to
 */
export function moveInstrumentation(from, to) {
  moveAttributes(
    from,
    to,
    [...from.attributes]
      .map(({ nodeName }) => nodeName)
      .filter((attr) => attr.startsWith('data-aue-') || attr.startsWith('data-richtext-')),
  );
}

/**
- Applies custom CSS classes authored via the section `classes` field.
- @param {Element} main The main container element
 */
function decorateSectionClasses(main) {
  main.querySelectorAll(':scope > .section').forEach((section) => {
    const applied = section.dataset.appliedClasses;
    if (applied) {
      applied.split(/\s+/).filter(Boolean).forEach((cls) => section.classList.remove(cls));
      delete section.dataset.appliedClasses;
    }

    let rawClasses = (
      section.dataset.classes
      || section.dataset.cssclasses
      || section.dataset.customClasses
      || section.dataset.customclasses
      || section.getAttribute('classes')
      || ''
    ).trim();

    if (!rawClasses) {
      section.querySelectorAll('.section-metadata > div, .section-metadata tr').forEach((row) => {
        const cells = row.children;
        const key = cells[0]?.textContent?.trim().toLowerCase().replace(/[\s_-]+/g, '');
        const val = cells[1]?.textContent?.trim() || '';
        if (!rawClasses && (key === 'classes' || key === 'cssclasses' || key === 'style')) {
          rawClasses = val;
        }
      });
    }

    // Debug what attributes actually exist on the section
    // eslint-disable-next-line no-console
    console.debug('Section class sources:', {
      rawClasses,
      dataset: { ...section.dataset },
      aueProp: section.getAttribute('data-aue-prop'),
    });

    if (!rawClasses) return;

    const tokens = rawClasses
      .split(/[\s,]+/)
      .map((token) => token.trim())
      .filter(Boolean);

    if (!tokens.length) return;
    section.classList.add(...tokens);
    section.dataset.appliedClasses = tokens.join(' ');
  });
}

/**
- Applies uploaded background media when a section uses background === 'upload'.
- @param {Element} main The main container element
 */
function decorateSectionBackgroundUploads(main) {
  main.querySelectorAll(':scope > .section').forEach((section) => {
    const bg = (section.dataset.background || '').trim().toLowerCase();
    const rawUpload = (
      section.dataset.backgroundUpload
      || section.dataset.backgroundupload
      || ''
    ).trim();
    const uploadSrc = resolveAssetUrl(rawUpload);

    section.classList.remove('section--bg-upload');
    section.querySelector(':scope > .section-bg-media')?.remove();
    section.style.removeProperty('--section-bg-image');

    if (bg !== 'upload' || !uploadSrc) return;

    section.classList.add('section--bg-upload');

    if (/\.(mp4|webm|ogg)(\?|#|$)/i.test(uploadSrc)) {
      const video = document.createElement('video');
      video.className = 'section-bg-media';
      video.muted = true;
      video.defaultMuted = true;
      video.setAttribute('muted', '');
      video.autoplay = true;
      video.loop = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.addEventListener('error', () => {
        // eslint-disable-next-line no-console
        console.warn('Section background video failed to load:', uploadSrc, video.error);
        section.classList.remove('section--bg-upload');
        video.remove();
      });
      video.src = uploadSrc;
      section.prepend(video);
      video.play().catch(() => {});
    } else {
      section.style.setProperty('--section-bg-image', `url("${uploadSrc}")`);
    }
  });
}

/**
- load fonts.css and set a session storage flag
 */
async function loadFonts() {
  await loadCSS(`${window.hlx.codeBasePath}/styles/fonts.css`);
  try {
    if (!window.location.hostname.includes('localhost')) sessionStorage.setItem('fonts-loaded', 'true');
  } catch (e) {
    // do nothing
  }
}

/**
- Builds all synthetic blocks in a container element.
- @param {Element} main The container element
 */
function buildAutoBlocks() {
  try {
    // TODO: add auto block, if needed
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Auto Blocking failed', error);
  }
}

/**
- Decorates formatted links to style them as buttons.
- @param {HTMLElement} main The main container element
 */
export function decorateButtons(main) {
  main.querySelectorAll('p a[href]').forEach((a) => {
    a.title = a.title || a.textContent;
    const p = a.closest('p');
    const text = a.textContent.trim();

    // quick structural checks
    if (a.querySelector('img') || p.textContent.trim() !== text) return;

    // skip URL display links
    try {
      if (new URL(a.href).href === new URL(text, window.location).href) return;
    } catch { /* continue */ }

    // require authored formatting for buttonization
    const strong = a.closest('strong');
    const em = a.closest('em');
    if (!strong && !em) return;

    p.className = 'button-wrapper';
    a.className = 'button';
    if (strong && em) { // high-impact call-to-action
      a.classList.add('accent');
      const outer = strong.contains(em) ? strong : em;
      outer.replaceWith(a);
    } else if (strong) {
      a.classList.add('primary');
      strong.replaceWith(a);
    } else {
      a.classList.add('secondary');
      em.replaceWith(a);
    }
  });
}

/**
- Decorates the main element.
- @param {Element} main The main element
 */
// eslint-disable-next-line import/prefer-default-export
export function decorateMain(main) {
  decorateIcons(main);
  buildAutoBlocks(main);
  decorateSections(main);
  decorateSectionClasses(main);
  decorateSectionBackgroundUploads(main);
  decorateBlocks(main);
  decorateButtons(main);
}

/**
- Loads everything needed to get to LCP.
- @param {Element} doc The container element
 */
async function loadEager(doc) {
  document.documentElement.lang = 'en';
  decorateTemplateAndTheme();
  const main = doc.querySelector('main');
  if (main) {
    decorateMain(main);
    document.body.classList.add('appear');
    await loadSection(main.querySelector('.section'), waitForFirstImage);
  }

  try {
    /* if desktop (proxy for fast connection) or fonts already loaded, load fonts.css */
    if (window.innerWidth >= 900 || sessionStorage.getItem('fonts-loaded')) {
      loadFonts();
    }
  } catch (e) {
    // do nothing
  }
}

/**
- Loads everything that doesn't need to be delayed.
- @param {Element} doc The container element
 */
async function loadLazy(doc) {
  loadHeader(doc.querySelector('header'));

  const main = doc.querySelector('main');
  await loadSections(main);
  decorateSectionClasses(main);
  decorateSectionBackgroundUploads(main);

  const { hash } = window.location;
  const element = hash ? doc.getElementById(hash.substring(1)) : false;
  if (hash && element) element.scrollIntoView();

  loadFooter(doc.querySelector('footer'));

  loadCSS(`${window.hlx.codeBasePath}/styles/lazy-styles.css`);
  loadFonts();
}

/**
- Loads everything that happens a lot later,
- without impacting the user experience.
 */
function loadDelayed() {
  // eslint-disable-next-line import/no-cycle
  window.setTimeout(() => import('./delayed.js'), 3000);
  // load anything that can be postponed to the latest here
}

async function loadPage() {
  if (redirectRootToEnglish()) return;
  await loadEager(document);
  await loadLazy(document);
  loadDelayed();
}

loadPage();
