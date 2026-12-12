function pressOnly(buttons, selected) {
  for (const button of buttons) {
    button.setAttribute('aria-pressed', String(button === selected));
  }
}

const consolePanel = document.querySelector('[data-console]');
const projectButtons = Array.from(consolePanel.querySelectorAll('[data-project]'));
const scenes = Array.from(consolePanel.querySelectorAll('[data-scene]'));
const heroAction = document.querySelector('[data-hero-link]');
const heroJump = document.querySelector('[data-hero-jump]');
const heroCaption = document.querySelector('[data-hero-caption]');
const heroProjects = {
  fit: { target: '#molfit', action: 'MolFit ausprobieren', caption: 'Krafttraining · Ernährung · Coach' },
  books: { target: '#molbooks', action: 'MolBooks ausprobieren', caption: 'Bibliothek · Lesetimer · Statistik' },
  cloud: { target: '#molcloud', action: 'MolCloud ausprobieren', caption: 'Inventar · Dienste · Datenwege' }
};

consolePanel.querySelector('.switcher').hidden = false;
for (const button of projectButtons) {
  button.addEventListener('click', () => {
    const key = button.dataset.project;
    const project = heroProjects[key];
    pressOnly(projectButtons, button);
    consolePanel.dataset.theme = key;
    for (const scene of scenes) scene.hidden = scene.dataset.scene !== key;
    heroAction.href = project.target;
    heroAction.firstChild.nodeValue = project.action + ' ';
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

for (const project of document.querySelectorAll('[data-project-panel]')) {
  const switcher = project.querySelector('.switcher');
  const buttons = Array.from(switcher.querySelectorAll('[data-pane]'));
  const panels = project.querySelectorAll('[data-panel-content]');
  const note = project.querySelector('[data-panel-note]');
  switcher.hidden = false;
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const pane = button.dataset.pane;
      pressOnly(buttons, button);
      for (const panel of panels) panel.hidden = panel.dataset.panelContent !== pane;
      note.textContent = pane === 'demo' ? 'Demodaten' : 'iPhone · Aufnahmen';
    });
  }
}

const lightbox = document.querySelector('.image-dialog');
for (const gallery of document.querySelectorAll('[data-gallery]')) {
  const shot = gallery.querySelector('[data-enlarge]');
  const image = shot.querySelector('img');
  const buttons = Array.from(gallery.querySelectorAll('[data-image]'));
  let current = 0;
  let touchStart;
  let swipedUntil = 0;

  function select(index) {
    current = (index + buttons.length) % buttons.length;
    const button = buttons[current];
    pressOnly(buttons, button);
    image.src = button.dataset.image;
    image.alt = button.dataset.alt;
    shot.href = button.dataset.image;
  }

  for (const [index, button] of buttons.entries()) {
    button.addEventListener('click', () => select(index));
  }
  for (const arrow of gallery.querySelectorAll('[data-step]')) {
    arrow.addEventListener('click', () => select(current + Number(arrow.dataset.step)));
  }
  gallery.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    select(current + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  shot.addEventListener('touchstart', (event) => {
    touchStart = event.changedTouches[0];
  }, { passive: true });
  shot.addEventListener('touchend', (event) => {
    if (!touchStart) return;
    const touch = event.changedTouches[0];
    const distance = touch.clientX - touchStart.clientX;
    if (Math.abs(distance) > 42 && Math.abs(distance) > Math.abs(touch.clientY - touchStart.clientY)) {
      swipedUntil = performance.now() + 400;
      select(current + (distance < 0 ? 1 : -1));
    }
    touchStart = undefined;
  }, { passive: true });
  shot.addEventListener('click', (event) => {
    if (performance.now() < swipedUntil) {
      event.preventDefault();
      return;
    }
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

const fit = document.querySelector('[data-fit]');
const sets = Array.from(fit.querySelectorAll('[data-set]'));
const setCounter = fit.querySelector('[data-fit-counter]');
const load = fit.querySelector('[data-fit-load]');
const fitProgress = fit.querySelector('progress');
const fitStatus = fit.querySelector('[data-fit-status]');
const fitTimer = fit.querySelector('[data-fit-timer]');
const skipPause = fit.querySelector('[data-skip]');
const resetFit = fit.querySelector('[data-fit-reset]');
let setCount = 0;
let pauseEnd = 0;
let ticker;

function updateWorkout() {
  setCounter.textContent = `${setCount} / ${sets.length} Sätze`;
  load.textContent = `${new Intl.NumberFormat('de-DE').format(setCount * 60 * 8)} kg Volumen`;
  fitProgress.value = setCount;
  for (const [index, button] of sets.entries()) {
    button.setAttribute('aria-pressed', String(index < setCount));
    button.disabled = index !== setCount || Boolean(pauseEnd);
  }
  skipPause.hidden = !pauseEnd;
  fitTimer.hidden = !pauseEnd;
  resetFit.hidden = setCount !== sets.length;
}

function endPause(focusNext) {
  clearInterval(ticker);
  pauseEnd = 0;
  updateWorkout();
  fitStatus.textContent = 'Der nächste Satz ist bereit.';
  if (focusNext) sets[setCount].focus({ preventScroll: true });
}

function updateTimer() {
  const remaining = Math.max(0, Math.ceil((pauseEnd - Date.now()) / 1000));
  fitTimer.textContent = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`;
  if (!remaining) endPause(document.activeElement === skipPause);
}

for (const button of sets) {
  button.addEventListener('click', () => {
    setCount++;
    if (setCount === sets.length) {
      updateWorkout();
      fitStatus.textContent = 'Training abgeschlossen. Alle drei Sätze gespeichert.';
      resetFit.focus({ preventScroll: true });
      return;
    }
    pauseEnd = Date.now() + 90000;
    fitStatus.textContent = 'Satz gespeichert. Pause läuft.';
    updateWorkout();
    updateTimer();
    ticker = setInterval(updateTimer, 250);
    skipPause.focus({ preventScroll: true });
  });
}

skipPause.addEventListener('click', () => endPause(true));
resetFit.addEventListener('click', () => {
  setCount = 0;
  updateWorkout();
  fitStatus.textContent = 'Hake den ersten Satz ab.';
  sets[0].focus({ preventScroll: true });
});

const books = document.querySelector('[data-books]');
const readingForm = books.querySelector('form');
const pageInput = books.querySelector('input');
const saveReading = readingForm.querySelector('[type="submit"]');
const stepButtons = Array.from(readingForm.querySelectorAll('[data-page-step]'));
const bookPage = books.querySelector('[data-book-page]');
const bookPct = books.querySelector('[data-book-pct]');
const streak = books.querySelector('[data-streak]');
const booksStatus = books.querySelector('[data-books-status]');
const booksProgress = books.querySelector('progress');
const resetBooks = books.querySelector('[data-books-reset]');
const startPage = 112;
const totalPages = booksProgress.max;
let page = startPage;

function updateReading() {
  const remaining = totalPages - page;
  pageInput.max = remaining;
  pageInput.value = remaining ? Math.min(Number(pageInput.value) || 20, remaining) : 0;
  pageInput.disabled = !remaining;
  saveReading.disabled = !remaining;
  resetBooks.hidden = page === startPage;
  for (const button of stepButtons) button.disabled = !remaining;
  bookPage.textContent = `Seite ${page} von ${totalPages}`;
  bookPct.textContent = `${Math.round(100 * page / totalPages)} %`;
  booksProgress.value = page;
  streak.textContent = page > startPage ? '4 Tage in Folge' : '3 Tage in Folge';
}

for (const button of stepButtons) {
  button.addEventListener('click', () => {
    const target = (Number(pageInput.value) || 0) + Number(button.dataset.pageStep);
    pageInput.value = Math.min(totalPages - page, Math.max(1, target));
  });
}
readingForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const read = pageInput.valueAsNumber;
  if (!Number.isInteger(read) || read < 1 || read > totalPages - page) return;
  page += read;
  updateReading();
  booksStatus.textContent = page === totalPages
    ? 'Buch beendet. Lesesitzung gespeichert.'
    : `${read} Seiten gespeichert. Weiter geht es ab Seite ${page}.`;
  if (page === totalPages) resetBooks.focus({ preventScroll: true });
});

resetBooks.addEventListener('click', () => {
  page = startPage;
  pageInput.value = 20;
  updateReading();
  booksStatus.textContent = 'Was hast du heute gelesen?';
  pageInput.focus({ preventScroll: true });
});

const atlas = document.querySelector('[data-atlas]');
const atlasBody = atlas.querySelector('.atlas-body');
const atlasMap = atlas.querySelector('.atlas-map');
const atlasRoot = atlas.querySelector('[data-atlas-root]');
const atlasNodes = atlas.querySelector('.atlas-nodes');
const atlasBack = atlas.querySelector('.atlas-back');
const atlasDetail = atlas.querySelector('.atlas-detail');
const overview = Array.from(atlasNodes.children);
const services = [
  { title: 'Webdienst', connections: ['Browser', 'Datenbank', 'Dateispeicher'], detail: 'Der Webdienst beantwortet Anfragen, liest Inhalte und liefert Dateien aus.' },
  { title: 'Datenbank', connections: ['Webdienst', 'Metadaten', 'Sicherung'], detail: 'Die Datenbank speichert Inhalte und Metadaten. Eine Sicherung exportiert den Datenstand.' },
  { title: 'Speicher', connections: ['Webdienst', 'Medien', 'Sicherung'], detail: 'Der Speicher stellt Medien für den Webdienst bereit und wird separat gesichert.' }
];
let activeNode = null;

for (const button of overview) {
  button.addEventListener('click', () => {
    activeNode = button;
    const service = services[Number(button.dataset.node)];
    const connections = service.connections.map((name) => {
      const item = document.createElement('span');
      item.textContent = name;
      return item;
    });
    atlasRoot.textContent = service.title;
    atlasNodes.replaceChildren(...connections);
    atlasNodes.setAttribute('aria-label', 'Verbindungen von ' + service.title);
    atlasDetail.textContent = service.detail;
    atlasBody.dataset.zoom = 'in';
    atlasBack.hidden = false;
    atlasBack.focus({ preventScroll: true });
  });
}

atlasBack.addEventListener('click', () => {
  atlasRoot.textContent = 'Demo-Host';
  atlasNodes.replaceChildren(...overview);
  atlasNodes.setAttribute('aria-label', 'Beispieldienst auswählen');
  atlasDetail.textContent = 'Wähle einen Dienst, um seine Verbindungen zu sehen.';
  delete atlasBody.dataset.zoom;
  atlasBack.hidden = true;
  activeNode.focus({ preventScroll: true });
});

atlasMap.addEventListener('dblclick', (event) => {
  if (activeNode && !atlasBack.hidden && !event.target.closest('button')) atlasBack.click();
});
