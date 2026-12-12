import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

// media query match that indicates mobile/tablet width.
const isDesktop = window.matchMedia('(min-width: 900px)');

const SUPPORTED_LOCALES = [
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
];

const THEME_STORAGE_KEY = 'site-theme';
const THEME_OPTIONS = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];
const ALLOWED_THEMES = new Set(THEME_OPTIONS.map(({ value }) => value));

const MEGA_MENU_IMAGE_MAP = {
  solutions: '/icons/mega-solutions.jpg',
  technology: '/icons/mega-technology.jpg',
};

function getSavedTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved && ALLOWED_THEMES.has(saved) ? saved : 'light';
  } catch {
    return 'light';
  }
}

function applyTheme(theme) {
  const nextTheme = ALLOWED_THEMES.has(theme) ? theme : 'light';
  document.documentElement.setAttribute('data-theme', nextTheme);

  try {
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  } catch {
    // ignore storage errors in restricted contexts
  }

  document.dispatchEvent(
    new CustomEvent('eds:theme-change', { detail: { theme: nextTheme } }),
  );
}

function getCurrentLocale(pathname = window.location.pathname) {
  const match = pathname.match(/^\/(fr)(?:\/|$)/i);
  return match ? match[1].toLowerCase() : 'en';
}

function getTargetPath(
  targetLocale,
  pathname = window.location.pathname,
  search = window.location.search,
) {
  // Strip any existing /en or /fr prefix so we can apply the selected locale cleanly
  const stripped = pathname.replace(/^\/(?:en|fr)(?=\/|$)/i, '') || '/';
  const normalizedBase = stripped.startsWith('/') ? stripped : `/${stripped}`;
  const localePath = normalizedBase === '/'
    ? `/${targetLocale}/`
    : `/${targetLocale}${normalizedBase}`;
  return `${localePath}${search}`;
}

function loadHeaderIcon(iconName, targetEl) {
  const basePath = window.hlx?.codeBasePath || '';
  fetch(`${basePath}/icons/${iconName}.svg`)
    .then((resp) => (resp.ok ? resp.text() : ''))
    .then((svgText) => {
      if (svgText) {
        // eslint-disable-next-line no-param-reassign
        targetEl.innerHTML = svgText;
      }
    })
    .catch(() => {
      // Fallback if icon asset is unavailable
    });
}

function createThemeToggle() {
  const currentTheme = getSavedTheme();

  const wrapper = document.createElement('div');
  wrapper.className = 'theme-switcher';

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'theme-toggle';
  button.setAttribute('role', 'switch');

  const sunIcon = document.createElement('span');
  sunIcon.className = 'icon icon-sun';
  sunIcon.setAttribute('aria-hidden', 'true');

  const moonIcon = document.createElement('span');
  moonIcon.className = 'icon icon-moon';
  moonIcon.setAttribute('aria-hidden', 'true');

  loadHeaderIcon('sun', sunIcon);
  loadHeaderIcon('moon', moonIcon);

  const syncToggle = (theme) => {
    const isDark = theme === 'dark';
    button.setAttribute('aria-checked', String(isDark));
    button.setAttribute(
      'aria-label',
      isDark ? 'Switch to light theme' : 'Switch to dark theme',
    );
    button.dataset.theme = theme;
  };

  syncToggle(currentTheme);
  applyTheme(currentTheme);

  button.addEventListener('click', () => {
    const nextTheme = button.getAttribute('aria-checked') === 'true' ? 'light' : 'dark';
    applyTheme(nextTheme);
    syncToggle(nextTheme);
  });

  button.append(sunIcon, moonIcon);
  wrapper.append(button);
  return wrapper;
}

function createLanguageDropdown() {
  const currentLocale = getCurrentLocale();

  const wrapper = document.createElement('div');
  wrapper.className = 'lang-switcher';
  const icon = document.createElement('span');
  icon.classList.add('icon', 'icon-globe');

  fetch(`${window.hlx?.codeBasePath || ''}/icons/globe.svg`)
    .then((resp) => (resp.ok ? resp.text() : ''))
    .then((svgText) => {
      icon.innerHTML = svgText;
      const svg = icon.querySelector('svg');
      if (!svg) return;

      svg.setAttribute('fill', 'currentColor');
      svg.querySelectorAll('*').forEach((el) => {
        if (el.getAttribute('fill') && el.getAttribute('fill') !== 'none') {
          el.setAttribute('fill', 'currentColor');
        }
        if (el.getAttribute('fill') && el.getAttribute('fill') !== 'none') {
          el.setAttribute('fill', 'currentColor');
        }
      });
    });

  wrapper.append(icon);
  const select = document.createElement('select');
  select.setAttribute('aria-label', 'Select language');

  SUPPORTED_LOCALES.forEach(({ code }) => {
    const option = document.createElement('option');
    option.value = code;
    option.textContent = code;
    option.selected = code === currentLocale;
    select.append(option);
  });

  select.addEventListener('change', (e) => {
    window.location.assign(getTargetPath(e.target.value));
  });

  wrapper.append(select);
  return wrapper;
}

function getDirectLabelText(li) {
  const directEl = li.querySelector(':scope > a, :scope > p');
  if (directEl?.textContent?.trim()) {
    return directEl.textContent.trim();
  }

  return [...li.childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent.trim())
    .join(' ')
    .trim();
}

function getListItemText(li) {
  const directEl = li.querySelector(':scope > p, :scope > a');
  if (directEl?.textContent?.trim()) {
    return directEl.textContent.trim();
  }

  return [...li.childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent.trim())
    .join(' ')
    .trim();
}

function hydrateMegaMenu(navSections) {
  const topItems = navSections.querySelectorAll(
    ':scope .default-content-wrapper > ul > li',
  );

  topItems.forEach((li) => {
    const subUl = li.querySelector(':scope > ul');
    if (!subUl) return;

    // Populate main menu title so CSS ::after renders "Solutions ›" / "Technology ›"
    const titleText = getDirectLabelText(li);
    if (titleText) {
      subUl.dataset.menuTitle = titleText;
    }

    // Look for a text-authored marker item like "image: /path/to/img.jpg" or "menu-image: key"
    const markerLi = [...subUl.querySelectorAll(':scope > li')].find(
      (childLi) => {
        if (childLi.querySelector(':scope > ul')) return false;
        return /^(image|menu-image)\s*:/i.test(getListItemText(childLi));
      },
    );

    if (!markerLi) return;

    const rawText = getListItemText(markerLi);
    const match = rawText.match(/^(image|menu-image)\s*:\s*(.+)$/i);

    if (match) {
      const [, type, rawValue] = match;
      const cleanValue = rawValue.trim();
      const resolvedUrl = type.toLowerCase() === 'menu-image'
        ? MEGA_MENU_IMAGE_MAP[cleanValue.toLowerCase()]
        : cleanValue;

      if (resolvedUrl) {
        subUl.style.setProperty('--mega-menu-image', `url("${resolvedUrl}")`);
      }
    }

    // Remove the helper marker from the rendered list
    markerLi.remove();
  });
}

async function resolveNavFragment(locale) {
  const navMeta = getMetadata('nav');

  if (navMeta) {
    return loadFragment(new URL(navMeta, window.location).pathname);
  }

  if (locale === 'fr') {
    return loadFragment('/fr/nav');
  }

  // Try /en/nav first, then fallback to root /nav if present
  const enNav = await loadFragment('/en/nav');
  if (enNav) return enNav;
  return loadFragment('/nav');
}

function closeOnEscape(e) {
  if (e.code === 'Escape') {
    const nav = document.getElementById('nav');
    if (!nav) return;
    const navSections = nav.querySelector('.nav-sections');
    if (!navSections) return;
    const navSectionExpanded = navSections.querySelector(
      '[aria-expanded="true"]',
    );
    if (navSectionExpanded && isDesktop.matches) {
      // eslint-disable-next-line no-use-before-define
      toggleAllNavSections(navSections);
      navSectionExpanded.focus();
    } else if (!isDesktop.matches) {
      // eslint-disable-next-line no-use-before-define
      toggleMenu(nav, navSections);
      nav.querySelector('button')?.focus();
    }
  }
}

function closeOnFocusLost(e) {
  const nav = e.currentTarget;
  if (!nav.contains(e.relatedTarget)) {
    const navSections = nav.querySelector('.nav-sections');
    if (!navSections) return;
    const navSectionExpanded = navSections.querySelector(
      '[aria-expanded="true"]',
    );
    if (navSectionExpanded && isDesktop.matches) {
      // eslint-disable-next-line no-use-before-define
      toggleAllNavSections(navSections, false);
    } else if (!isDesktop.matches) {
      // eslint-disable-next-line no-use-before-define
      toggleMenu(nav, navSections, false);
    }
  }
}

function openOnKeydown(e) {
  const focused = document.activeElement;
  const isNavDrop = focused?.className === 'nav-drop';
  if (isNavDrop && (e.code === 'Enter' || e.code === 'Space')) {
    const dropExpanded = focused.getAttribute('aria-expanded') === 'true';
    // eslint-disable-next-line no-use-before-define
    toggleAllNavSections(focused.closest('.nav-sections'));
    focused.setAttribute('aria-expanded', dropExpanded ? 'false' : 'true');
  }
}

function focusNavSection() {
  document.activeElement?.addEventListener('keydown', openOnKeydown);
}

/**
 * Toggles all nav sections
 * @param {Element} sections The container element
 * @param {Boolean} expanded Whether the element should be expanded or collapsed
 */
function toggleAllNavSections(sections, expanded = false) {
  if (!sections) return;
  sections
    .querySelectorAll('.nav-sections .default-content-wrapper > ul > li')
    .forEach((section) => {
      section.setAttribute('aria-expanded', expanded);
    });
}

/**
 * Toggles the entire nav
 * @param {Element} nav The container element
 * @param {Element} navSections The nav sections within the container element
 * @param {*} forceExpanded Optional param to force nav expand behavior when not null
 */
function toggleMenu(nav, navSections, forceExpanded = null) {
  const expanded = forceExpanded !== null
    ? !forceExpanded
    : nav.getAttribute('aria-expanded') === 'true';
  const button = nav.querySelector('.nav-hamburger button');
  document.body.style.overflowY = expanded || isDesktop.matches ? '' : 'hidden';
  nav.setAttribute('aria-expanded', expanded ? 'false' : 'true');
  toggleAllNavSections(
    navSections,
    expanded || isDesktop.matches ? 'false' : 'true',
  );
  if (button) {
    button.setAttribute(
      'aria-label',
      expanded ? 'Open navigation' : 'Close navigation',
    );
  }

  // enable nav dropdown keyboard accessibility
  if (navSections) {
    const navDrops = navSections.querySelectorAll('.nav-drop');
    if (isDesktop.matches) {
      navDrops.forEach((drop) => {
        if (!drop.hasAttribute('tabindex')) {
          drop.setAttribute('tabindex', 0);
          drop.addEventListener('focus', focusNavSection);
        }
      });
    } else {
      navDrops.forEach((drop) => {
        drop.removeAttribute('tabindex');
        drop.removeEventListener('focus', focusNavSection);
      });
    }
  }

  // enable menu collapse on escape keypress
  if (!expanded || isDesktop.matches) {
    window.addEventListener('keydown', closeOnEscape);
    nav.addEventListener('focusout', closeOnFocusLost);
  } else {
    window.removeEventListener('keydown', closeOnEscape);
    nav.removeEventListener('focusout', closeOnFocusLost);
  }
}

/**
 * loads and decorates the header, mainly the nav
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  const currentLocale = getCurrentLocale();
  const fragment = await resolveNavFragment(currentLocale);

  block.textContent = '';
  const nav = document.createElement('nav');
  nav.id = 'nav';

  if (fragment) {
    while (fragment.firstElementChild) nav.append(fragment.firstElementChild);
  }

  const classes = ['brand', 'sections', 'tools'];
  classes.forEach((c, i) => {
    const section = nav.children[i];
    if (section) section.classList.add(`nav-${c}`);
  });

  let navTools = nav.querySelector('.nav-tools');
  if (!navTools) {
    navTools = document.createElement('div');
    navTools.className = 'nav-tools';
    nav.append(navTools);
  }
  navTools.append(createLanguageDropdown(), createThemeToggle());

  const navBrand = nav.querySelector('.nav-brand');
  const brandLink = navBrand?.querySelector('.button');
  if (brandLink) {
    brandLink.className = '';
    const buttonContainer = brandLink.closest('.button-container');
    if (buttonContainer) buttonContainer.className = '';
  }

  const navSections = nav.querySelector('.nav-sections');
  if (navSections) {
    hydrateMegaMenu(navSections);

    navSections
      .querySelectorAll(':scope .default-content-wrapper > ul > li')
      .forEach((navSection) => {
        if (navSection.querySelector('ul')) navSection.classList.add('nav-drop');
        navSection.addEventListener('click', () => {
          if (isDesktop.matches) {
            const expanded = navSection.getAttribute('aria-expanded') === 'true';
            toggleAllNavSections(navSections);
            navSection.setAttribute(
              'aria-expanded',
              expanded ? 'false' : 'true',
            );
          }
        });
      });
  }

  // hamburger for mobile
  const hamburger = document.createElement('div');
  hamburger.classList.add('nav-hamburger');
  hamburger.innerHTML = `<button type="button" aria-controls="nav" aria-label="Open navigation">
      <span class="nav-hamburger-icon"></span>
    </button>`;
  hamburger.addEventListener('click', () => toggleMenu(nav, navSections));
  nav.prepend(hamburger);
  nav.setAttribute('aria-expanded', 'false');

  // prevent mobile nav behavior on window resize
  toggleMenu(nav, navSections, isDesktop.matches);
  isDesktop.addEventListener('change', () => toggleMenu(nav, navSections, isDesktop.matches));

  const navWrapper = document.createElement('div');
  navWrapper.className = 'nav-wrapper';
  navWrapper.append(nav);
  block.append(navWrapper);
}
