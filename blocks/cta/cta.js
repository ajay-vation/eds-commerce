import { moveInstrumentation } from '../../scripts/scripts.js';

export default function decorate(block) {
  const link = block.querySelector('a[href]');
  if (!link) return;

  // target comes through as its own cell
  const target = [...block.querySelectorAll('div > div')]
    .map((c) => c.textContent.trim())
    .find((t) => t === '_blank' || t === '_self');

  const a = document.createElement('a');
  a.href = link.href;
  a.title = link.title || link.textContent.trim();
  a.textContent = link.textContent.trim();
  a.className = 'button';
  if (target === '_blank') {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }

  // copy variant/size classes from the block onto the anchor
  [...block.classList]
    .filter((c) => !['cta', 'block'].includes(c))
    .forEach((c) => a.classList.add(c));

  moveInstrumentation(link, a);
  block.replaceChildren(a);
}
