export default function decorate(block) {
  if (block.dataset.formDecorated === 'true') return;

  const link = block.querySelector('a[href]');
  const src = (link?.getAttribute('href') || block.textContent || '').trim();
  if (!src) return;

  const iframe = document.createElement('iframe');
  iframe.src = src;
  iframe.loading = 'lazy';
  iframe.title = link?.textContent?.trim() || 'Contact Us Form';
  iframe.style.width = '100%';
  iframe.style.minHeight = '520px';
  iframe.style.border = '0';
  iframe.setAttribute(
    'sandbox',
    'allow-scripts allow-same-origin allow-forms allow-popups',
  );

  block.dataset.formDecorated = 'true';
  block.replaceChildren(iframe);
}
