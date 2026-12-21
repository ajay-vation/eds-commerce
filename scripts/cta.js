const SIZES = ['sm', 'md', 'lg'];
const TARGETS = ['_self', '_blank'];
const VARIANT_RE = /^((primary|secondary|tertiary)-(filled|outline)|ghost|text-link|inverse|danger)$/;

/** Builds <p class="button-wrapper"><a class="button variant size"> */
export function buildCta(link, variant, size, target) {
  const a = document.createElement('a');
  a.href = link.href;
  a.textContent = link.textContent.trim();
  a.title = link.title || a.textContent;
  a.className = `button ${variant || 'primary-filled'} ${size || 'md'}`;
  if (target === '_blank') {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  const p = document.createElement('p');
  p.className = 'button-wrapper';
  p.append(a);
  return p;
}

/** Items: the CTA fields are the last 4 cells of a row (link, variant, size, target). */
export function decorateCtas(main) {
  main.querySelectorAll('.block:not(.cta) > div').forEach((row) => {
    const [linkCell, vCell, sCell, tCell] = [...row.children].slice(-4);
    if (!tCell) return;

    const [variant, size, target] = [vCell, sCell, tCell].map((c) => c.textContent.trim());
    if (!VARIANT_RE.test(variant) || !SIZES.includes(size) || !TARGETS.includes(target)) return;

    [vCell, sCell, tCell].forEach((c) => c.remove());
    const link = linkCell.querySelector('a[href]');
    if (!link) {
      linkCell.remove(); // no CTA authored
      return;
    }
    linkCell.replaceChildren(buildCta(link, variant, size, target));
  });
}
