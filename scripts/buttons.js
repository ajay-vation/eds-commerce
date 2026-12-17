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

function applyAuthoringOptions(link) {
  const wrapper = link.closest('.button-wrapper, .button-container, p');

  const variant = link.dataset.linkType
    || link.dataset.variant
    || wrapper?.dataset.linkType
    || [...link.classList].find((cls) => BUTTON_VARIANTS.has(cls))
    || [...(wrapper?.classList || [])].find((cls) => BUTTON_VARIANTS.has(cls))
    || 'primary-filled';

  if (BUTTON_VARIANTS.has(variant)) {
    link.classList.add(variant);
  }

  const size = link.dataset.linkSize
    || link.dataset.size
    || wrapper?.dataset.linkSize
    || [...link.classList].find((cls) => BUTTON_SIZES.has(cls))
    || [...(wrapper?.classList || [])].find((cls) => BUTTON_SIZES.has(cls))
    || 'md';

  if (BUTTON_SIZES.has(size)) {
    link.classList.add(size);
  }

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

export default function decorateButtons(main) {
  console.log(main);
  if (!main) return;

  main.querySelectorAll('p a[href]').forEach((a) => {
    const p = a.closest('p');
    const text = a.textContent.trim();

    if (a.querySelector('img') || !p || p.textContent.trim() !== text) return;

    // Skip raw URL text links like <a href="https://example.com">https://example.com</a>
    try {
      if (new URL(a.href, window.location.origin).href === new URL(text, window.location.origin).href) {
        return;
      }
    } catch { /* continue */ }

    a.title = a.title || a.textContent;

    const strong = a.closest('strong');
    const em = a.closest('em');

    p.classList.add('button-wrapper');
    a.classList.add('button');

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

  main.querySelectorAll('a.button').forEach((a) => {
    applyAuthoringOptions(a);
  });
}
