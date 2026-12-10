export default function decorate(block) {
  const rows = [...block.children];
  const firstRowCols = rows[0] ? [...rows[0].children] : [];

  if (firstRowCols.length > 0) {
    block.classList.add(`columns-${firstRowCols.length}-cols`);
  }

  rows.forEach((row) => {
    row.classList.add('columns-row');

    [...row.children].forEach((col, index) => {
      col.classList.add('columns-col', `columns-col-${index + 1}`);

      const pictures = col.querySelectorAll('picture');
      if (pictures.length > 1) {
        col.classList.add('columns-multi-img-col');
        block.classList.add('columns-has-multi-img');
      } else if (pictures.length === 1 && col.children.length === 1) {
        col.classList.add('columns-img-col');
      }
    });
  });
}
