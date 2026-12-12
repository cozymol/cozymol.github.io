function pressOnly(buttons, selected) {
  for (const button of buttons) {
    button.setAttribute('aria-pressed', String(button === selected));
  }
}

const consolePanel = document.querySelector('[data-console]');
const projectButtons = Array.from(consolePanel.querySelectorAll('[data-project]'));
const scenes = Array.from(consolePanel.querySelectorAll('[data-scene]'));
const heroJump = document.querySelector('[data-hero-jump]');
const heroCaption = document.querySelector('[data-hero-caption]');
const heroProjects = {
  fit: { target: '#molfit', action: 'MolFit ansehen', caption: 'Krafttraining · Ernährung · Coach' },
  books: { target: '#molbooks', action: 'MolBooks ansehen', caption: 'Bibliothek · Lesetimer · Statistik' },
  cloud: { target: '#molcloud', action: 'Zoomfahrt ansehen', caption: 'Inventar · Dienste · Datenwege' }
};

consolePanel.querySelector('.switcher').hidden = false;
for (const button of projectButtons) {
  button.addEventListener('click', () => {
    const key = button.dataset.project;
    const project = heroProjects[key];
    pressOnly(projectButtons, button);
    consolePanel.dataset.theme = key;
    for (const scene of scenes) scene.hidden = scene.dataset.scene !== key;
    heroJump.firstChild.nodeValue = project.action + ' ';
    heroJump.href = project.target;
    heroCaption.textContent = project.caption;
  });
}

if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
  const spotlight = consolePanel.querySelector('[data-reactive]');
  spotlight.addEventListener('pointermove', (event) => {
    const rect = spotlight.getBoundingClientRect();
    spotlight.style.setProperty('--x', `${100 * (event.clientX - rect.left) / rect.width}%`);
    spotlight.style.setProperty('--y', `${100 * (event.clientY - rect.top) / rect.height}%`);
  });
  spotlight.addEventListener('pointerleave', () => {
    spotlight.style.removeProperty('--x');
    spotlight.style.removeProperty('--y');
  });
}

const lightbox = document.querySelector('.image-dialog');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const stopSlideshows = [];

const viewerImage = lightbox.querySelector('.dialog-preview img');
let stepViewer;

for (const button of lightbox.querySelectorAll('[data-viewer-step]')) {
  button.addEventListener('click', () => stepViewer(Number(button.dataset.viewerStep)));
}
lightbox.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  stepViewer(event.key === 'ArrowLeft' ? -1 : 1);
});
lightbox.addEventListener('close', () => { stepViewer = undefined; });

for (const gallery of document.querySelectorAll('[data-gallery]')) {
  const shot = gallery.querySelector('[data-enlarge]');
  const image = shot.querySelector('img');
  const buttons = Array.from(gallery.querySelectorAll('[data-image]'));
  const sides = Array.from(gallery.querySelectorAll('[data-side]'));
  const count = gallery.querySelector('[data-count]');
  const title = gallery.querySelector('[data-title]');
  const caption = gallery.querySelector('[data-caption-text]');
  const play = gallery.querySelector('[data-play]');
  const arrows = Array.from(gallery.querySelectorAll('[data-step]'));
  const project = gallery.getAttribute('aria-label').replace(' iPhone-Aufnahmen', '');
  let current = 0;
  let touchStart;
  let swipedUntil = 0;
  let timer;

  function stop() {
    clearInterval(timer);
    timer = undefined;
    play.setAttribute('aria-pressed', 'false');
    play.textContent = '▶ Slideshow';
  }

  stopSlideshows.push(stop);

  function wrapped(index) {
    return (index + buttons.length) % buttons.length;
  }

  function select(index) {
    current = wrapped(index);
    const button = buttons[current];
    const label = button.textContent.trim();
    pressOnly(buttons, button);
    image.src = button.dataset.image;
    image.alt = project + ' · ' + label;
    shot.href = button.dataset.image;
    shot.setAttribute('aria-label', image.alt + ' vergrößern');
    for (const side of sides) side.src = buttons[wrapped(current + Number(side.dataset.side))].dataset.image;
    count.textContent = String(current + 1).padStart(2, '0') + ' / ' + String(buttons.length).padStart(2, '0');
    title.textContent = label;
    caption.textContent = button.dataset.caption;
    if (!motion.matches) {
      image.animate([{opacity: .45, translate: '0 6px'}, {opacity: 1, translate: '0 0'}], {duration: 300, easing: 'ease-out'});
    }
  }

  function change(index) {
    stop();
    select(index);
  }

  gallery.querySelector('.gallery-controls').hidden = false;
  play.hidden = false;
  for (const [index, button] of buttons.entries()) {
    button.addEventListener('click', () => change(index));
  }
  for (const arrow of arrows) {
    arrow.hidden = false;
    arrow.addEventListener('click', () => change(current + Number(arrow.dataset.step)));
  }
  play.addEventListener('click', () => {
    if (timer) {
      stop();
      return;
    }
    for (const stopSlideshow of stopSlideshows) stopSlideshow();
    select(current + 1);
    timer = setInterval(() => select(current + 1), 2800);
    play.setAttribute('aria-pressed', 'true');
    play.textContent = 'Ⅱ Pause';
  });
  gallery.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    change(current + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  const frames = gallery.querySelector('.gallery-frames');
  frames.addEventListener('touchstart', (event) => {
    touchStart = event.changedTouches[0];
  }, {passive: true});
  frames.addEventListener('touchend', (event) => {
    if (!touchStart) return;
    const touch = event.changedTouches[0];
    const distance = touch.clientX - touchStart.clientX;
    if (Math.abs(distance) > 42 && Math.abs(distance) > Math.abs(touch.clientY - touchStart.clientY)) {
      swipedUntil = performance.now() + 400;
      change(current + (distance < 0 ? 1 : -1));
    }
    touchStart = undefined;
  }, {passive: true});
  frames.addEventListener('touchcancel', () => { touchStart = undefined; }, {passive: true});
  shot.addEventListener('click', (event) => {
    if (performance.now() < swipedUntil) {
      event.preventDefault();
      return;
    }
    if (!lightbox.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    stop();
    function renderViewer() {
      viewerImage.src = shot.href;
      viewerImage.alt = image.alt;
      lightbox.querySelector('[data-viewer-project]').textContent = project + ' · ' + count.textContent;
      lightbox.querySelector('#viewer-title').textContent = title.textContent;
      lightbox.querySelector('[data-viewer-caption]').textContent = caption.textContent;
    }
    stepViewer = (step) => {
      select(current + step);
      renderViewer();
    };
    renderViewer();
    lightbox.showModal();
    event.preventDefault();
  });
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) for (const stop of stopSlideshows) stop();
});
lightbox.addEventListener('click', (event) => {
  if (event.target === lightbox) lightbox.close();
});

const film = document.querySelector('[data-cloud-film]');
const video = film.querySelector('video');
const chapterControls = film.querySelector('.film-chapters');
const chapters = Array.from(chapterControls.querySelectorAll('button'));
chapterControls.hidden = false;

for (const button of chapters) {
  button.addEventListener('click', () => {
    video.currentTime = Number(button.dataset.time);
    video.play().catch(() => video.focus());
  });
}
video.addEventListener('timeupdate', () => {
  const current = chapters.findLast(button => Number(button.dataset.time) <= video.currentTime);
  for (const button of chapters) {
    if (button === current) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
});
