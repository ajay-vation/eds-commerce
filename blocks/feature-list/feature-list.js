function copyAueAttributes(from, to) {
  if (!from || !to) return;
  [...from.attributes].forEach((attr) => {
    if (attr.name.startsWith('data-aue-') || attr.name.startsWith('data-richtext-')) {
      to.setAttribute(attr.name, attr.value);
      from.removeAttribute(attr.name);
    }
  });
}

function createTeaserElement(row) {
  const wrapper = document.createElement('div');
  wrapper.className = 'teaser__item';
  copyAueAttributes(row, wrapper);

  const mediaDiv = document.createElement('div');
  mediaDiv.className = 'teaser__media';

  const bodyDiv = document.createElement('div');
  bodyDiv.className = 'teaser__body';

  [...row.children].forEach((col, index) => {
    const picture = col.querySelector('picture');
    const link = col.querySelector('a');

    if (picture) {
      copyAueAttributes(col, mediaDiv);
      mediaDiv.append(picture);
    } else if (link && col.children.length === 1 && col.firstElementChild.tagName === 'P') {
      link.className = 'button teaser__cta';
      copyAueAttributes(col, link);
      bodyDiv.append(link);
    } else if (col.textContent.trim() !== '') {
      if (!bodyDiv.querySelector('.teaser__title') && index <= 1) {
        const title = document.createElement('h3');
        title.className = 'teaser__title';
        copyAueAttributes(col, title);
        title.innerHTML = col.innerHTML;
        bodyDiv.append(title);
      } else {
        const desc = document.createElement('div');
        desc.className = 'teaser__description';
        copyAueAttributes(col, desc);
        desc.innerHTML = col.innerHTML;
        bodyDiv.append(desc);
      }
    }
  });

  if (mediaDiv.children.length > 0) wrapper.append(mediaDiv);
  if (bodyDiv.children.length > 0) wrapper.append(bodyDiv);

  return wrapper;
}

export default function decorate(block) {
  const items = document.createElement('div');
  items.className = 'feature-list__items';

  [...block.children].forEach((row) => {
    const item = document.createElement('div');
    item.className = 'feature-list__item';
    item.append(createTeaserElement(row));
    items.append(item);
  });

  block.textContent = '';
  block.append(items);
}
