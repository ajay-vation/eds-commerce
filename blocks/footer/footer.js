import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

function getCurrentLocale(pathname = window.location.pathname) {
  const match = pathname.match(/^\/(fr)(?:\/|$)/i);
  return match ? match[1].toLowerCase() : 'en';
}

async function resolveFooterFragment(locale) {
  const footerMeta = getMetadata('footer');
  if (footerMeta) {
    return loadFragment(new URL(footerMeta, window.location).pathname);
  }

  if (locale === 'fr') {
    return loadFragment('/fr/footer');
  }

  const enFooter = await loadFragment('/en/footer');
  if (enFooter) return enFooter;
  return loadFragment('/footer');
}

function normalizeExternalHref(rawHref = '') {
  const trimmed = rawHref.trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

function decorateBrandLinks(brandSection) {
  if (!brandSection) return;

  brandSection.querySelectorAll('a[href]').forEach((link) => {
    const rawHref = link.getAttribute('href') || '';
    const normalized = normalizeExternalHref(rawHref);
    if (!normalized) return;

    link.setAttribute('href', normalized);

    let url;
    try {
      url = new URL(normalized, window.location.origin);
    } catch {
      return;
    }

    const isExternal = url.origin !== window.location.origin && /^https?:$/i.test(url.protocol);
    if (!isExternal) return;

    link.setAttribute('target', '_blank');
    link.setAttribute('rel', 'noopener noreferrer');

    const iconEl = link.querySelector('[data-icon-name], .icon');
    const iconName = iconEl?.getAttribute('data-icon-name')
      || [...(iconEl?.classList || [])]
        .find((c) => c.startsWith('icon-'))
        ?.replace(/^icon-/, '');

    if (!link.textContent.trim() && iconName && !link.getAttribute('aria-label')) {
      const label = iconName.charAt(0).toUpperCase() + iconName.slice(1);
      link.setAttribute('aria-label', `${label} (opens in a new tab)`);
    }
  });
}

function decorateFooterSections(footerRoot) {
  const sections = [...footerRoot.querySelectorAll(':scope > .section')];
  if (sections.length === 0) return;

  const brandSection = sections[0];
  const navSection = sections.length > 2 ? sections[1] : null;
  const legalSection = sections.length > 1 ? sections[sections.length - 1] : null;

  brandSection?.classList.add('footer__brand');
  navSection?.classList.add('footer__nav');
  legalSection?.classList.add('footer__legal');

  decorateBrandLinks(brandSection);

  // Group brand + nav sections into a single dark card wrapper while keeping
  // original section nodes (and UE data-aue-* attributes) intact.
  if (brandSection && navSection) {
    const topCard = document.createElement('div');
    topCard.className = 'footer__card';
    brandSection.before(topCard);
    topCard.append(brandSection, navSection);
  }

  // Mark top-level nested list items in the nav section as column groups
  navSection?.querySelectorAll('.default-content-wrapper > ul > li').forEach((col) => {
    col.classList.add('footer__col');
  });
}

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  const currentLocale = getCurrentLocale();
  const fragment = await resolveFooterFragment(currentLocale);

  block.textContent = '';
  if (!fragment) {
    // eslint-disable-next-line no-console
    console.warn(`Footer fragment not found for locale "${currentLocale}"`);
    return;
  }

  const footer = document.createElement('div');
  footer.className = 'footer__inner';
  while (fragment.firstElementChild) footer.append(fragment.firstElementChild);

  decorateFooterSections(footer);
  block.append(footer);
}
