const lightbox = document.querySelector('.image-dialog');

for (const gallery of document.querySelectorAll('[data-gallery]')) {
  const shot = gallery.querySelector('[data-enlarge]');
  const image = shot.querySelector('img');
  const controls = gallery.querySelector('.gallery-controls');
  const buttons = Array.from(controls.querySelectorAll('button'));

  controls.hidden = false;
  for (const button of buttons) {
    button.addEventListener('click', () => {
      for (const candidate of buttons) {
        candidate.setAttribute('aria-pressed', String(candidate === button));
      }
      image.src = button.dataset.image;
      image.alt = button.dataset.alt;
      shot.href = button.dataset.image;
    });
  }

  shot.addEventListener('click', (event) => {
    if (!lightbox.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const enlarged = new Image();
    enlarged.src = shot.href;
    enlarged.alt = image.alt;
    lightbox.querySelector('.dialog-preview').replaceChildren(enlarged);
    lightbox.showModal();
    event.preventDefault();
  });
}

lightbox.addEventListener('click', (event) => {
  if (event.target === lightbox) lightbox.close();
});

const atlas = document.querySelector('[data-atlas]');
const nodes = Array.from(atlas.querySelectorAll('button[data-detail]'));
const atlasDetail = atlas.querySelector('.atlas-detail');

for (const node of nodes) {
  node.addEventListener('click', () => {
    for (const candidate of nodes) {
      candidate.setAttribute('aria-pressed', String(candidate === node));
    }
    atlasDetail.textContent = node.dataset.detail;
  });
}
