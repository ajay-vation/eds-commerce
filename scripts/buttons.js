const BUTTON_VARIANTS = new Set([
  'primary',
  'secondary',
  'accent',
  'primary-filled',
  'primary-outline',
  'secondary-filled',
  'secondary-outline',
  'tertiary-filled',
  'tertiary-outline',
  'ghost',
  'text-link',
  'inverse',
  'danger',
]);

const BUTTON_SIZES = new Set(['sm', 'md', 'lg']);

/**
 * Applies authoring attributes/classes (variant, size, target) to a button link.
 * @param {HTMLAnchorElement} link
 */
function applyAuthoringOptions(link) {
  const wrapper = link.closest('.button-wrapper, .button-container, p');

  // Read variant from data-* attributes or wrapper/link classes (e.g., from UE/xwalk)
  const variant = link.dataset.linkType
    || link.dataset.variant
    || wrapper?.dataset.linkType
    || [...link.classList].find((cls) => BUTTON_VARIANTS.has(cls))
    || [...(wrapper?.classList || [])].find((cls) => BUTTON_VARIANTS.has(cls))
    || '';

  if (variant && BUTTON_VARIANTS.has(variant)) {
    link.classList.add(variant);
  }

  // Read size (sm, md, lg) from data-* or class list
  const size = link.dataset.linkSize
    || link.dataset.size
    || wrapper?.dataset.linkSize
    || [...link.classList].find((cls) => BUTTON_SIZES.has(cls))
    || [...(wrapper?.classList || [])].find((cls) => BUTTON_SIZES.has(cls))
    || '';

  if (size && BUTTON_SIZES.has(size)) {
    link.classList.add(size);
  }

  // Handle target (_blank / _self) safely
  const target = link.dataset.linkTarget
    || wrapper?.dataset.linkTarget
    || link.getAttribute('target')
    || '';

  if (target === '_blank') {
    link.setAttribute('target', '_blank');
    const rel = new Set((link.getAttribute('rel') || '').split(/\s+/).filter(Boolean));
    rel.add('noopener');
    rel.add('noreferrer');
    link.setAttribute('rel', [...rel].join(' '));
  }
}

/**
 * Decorates formatted links and authored button links as buttons.
 * @param {HTMLElement} main The main container element
 */
export default function decorateButtons(main) {
  if (!main) return;

  main.querySelectorAll('p a[href]').forEach((a) => {
    a.title = a.title || a.textContent;
    const p = a.closest('p');
    const text = a.textContent.trim();

    // Quick structural checks
    if (a.querySelector('img') || p.textContent.trim() !== text) return;

    // Skip URL display links
    try {
      if (new URL(a.href).href === new URL(text, window.location).href) return;
    } catch { /* continue */ }

    const strong = a.closest('strong');
    const em = a.closest('em');
    const hasAuthoringMeta = a.hasAttribute('data-link-type')
      || a.hasAttribute('data-link-size')
      || a.hasAttribute('data-link-target')
      || p.hasAttribute('data-link-type')
      || p.hasAttribute('data-link-size');

    // Require authored formatting or authoring metadata for buttonization
    if (!strong && !em && !hasAuthoringMeta) return;

    p.className = 'button-wrapper';
    a.className = 'button';

    if (strong && em) {
      a.classList.add('accent');
      const outer = strong.contains(em) ? strong : em;
      outer.replaceWith(a);
    } else if (strong) {
      a.classList.add('primary');
      strong.replaceWith(a);
    } else if (em) {
      a.classList.add('secondary');
      em.replaceWith(a);
    }

    applyAuthoringOptions(a);
  });

  // Also enhance any links that already have .button from Universal Editor / blocks
  main.querySelectorAll('a.button').forEach((a) => {
    applyAuthoringOptions(a);
  });
}
