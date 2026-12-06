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
  while (fragment.firstElementChild) footer.append(fragment.firstElementChild);

  block.append(footer);
}