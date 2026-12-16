'use strict';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const header = document.querySelector('header');
const menu = header.querySelector('.menu');
const nav = header.querySelector('nav');
const navLinks = [...nav.querySelectorAll('a')];
const sections = navLinks.map(link => document.querySelector(link.hash));

function setIcon(button, name) {
  button.querySelector('use').setAttribute('href', '#' + name);
}

function setMenu(open) {
  header.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  setIcon(menu, open ? 'close' : 'menu');
}

menu.hidden = false;
menu.addEventListener('click', () => setMenu(!header.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
header.addEventListener('focusout', event => {
  if (!header.contains(event.relatedTarget)) setMenu(false);
});

function markCurrent(buttons, selected) {
  for (const button of buttons) {
    if (button === selected) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
}

function press(buttons, selected) {
  for (const button of buttons) button.setAttribute('aria-pressed', String(button === selected));
}

let activeSection;
function updateNav() {
  header.classList.toggle('scrolled', scrollY > 24);
  const position = scrollY + innerHeight * .42;
  const last = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
  const index = last ? sections.length - 1 : sections.findLastIndex(section => section.offsetTop <= position);
  if (index !== activeSection) {
    markCurrent(navLinks, navLinks[index]);
    activeSection = index;
  }
}
addEventListener('scroll', updateNav, {passive: true});
addEventListener('resize', updateNav);
updateNav();

function reveal(element, start, duration = 580, delay = 0) {
  if (reduced.matches || !element.animate) return;
  element.animate([start, {opacity: 1, translate: '0 0', scale: '1', rotate: '0deg'}],
    {duration, delay, easing: 'cubic-bezier(.17,.79,.2,1)', fill: 'backwards'});
}

function onSwipe(area, change) {
  let start;
  let suppressUntil = 0;
  area.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive: true});
  area.addEventListener('touchcancel', () => { start = null; });
  area.addEventListener('touchend', event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.4)) {
      suppressUntil = performance.now() + 350;
      change(dx < 0 ? 1 : -1);
    }
  }, {passive: true});
  area.addEventListener('click', event => {
    if (performance.now() < suppressUntil) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
}

function onArrows(area, change) {
  area.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    change(event.key === 'ArrowLeft' ? -1 : 1);
  });
}

const showcase = document.querySelector('.showcase');
const phones = [...showcase.querySelectorAll('.device')];
const selector = showcase.querySelector('.selector');
const tabs = [...selector.querySelectorAll('button')];
let featured = 0;

function feature(index) {
  featured = (index + phones.length) % phones.length;
  press(tabs, tabs[featured]);
  showcase.style.setProperty('--light', ['#9dbaff','#ffd398','#ff9dda'][featured]);
  phones.forEach((phone, i) => {
    phone.dataset.place = ['front','left','right'][(i + phones.length - featured) % phones.length];
  });
}
tabs.forEach((tab, i) => tab.addEventListener('click', () => feature(i)));
onSwipe(showcase, step => feature(featured + step));
onArrows(selector, step => {
  feature(featured + step);
  tabs[featured].focus();
});
selector.hidden = false;
document.querySelectorAll('h1 > span, .lead, .actions').forEach((line, i) => {
  reveal(line, {opacity: 0, translate: '0 20px'}, 760, i * 70);
});
phones.forEach((phone, i) => {
  const offset = [0, 60, -60][i];
  reveal(phone, {opacity: 0, translate: offset + '% 15%', scale: '.74', rotate: offset / 4 + 'deg'}, 1100, 80 + i * 110);
});

const cases = document.querySelector('.cases');
const caseList = cases.querySelector('.case-list');
const choices = [...caseList.querySelectorAll('button')];
const trace = cases.querySelector('.trace');
const examples = choices.map(button => document.getElementById(button.getAttribute('aria-controls')));
function selectCase(index) {
  press(choices, choices[index]);
  trace.hidden = false;
  [...trace.children].forEach((diagram, i) => { diagram.hidden = i !== index; });
  examples.forEach((example, i) => example.classList.toggle('selected', i === index));
  reveal(examples[index], {opacity: 0, translate: '12px 0'}, 450);
}
choices.forEach((button, index) => button.addEventListener('click', () => {
  selectCase(index);
  history.replaceState(null, '', '#' + examples[index].id);
}));
caseList.hidden = false;
cases.classList.add('enhanced');
selectCase(0);

function showCaseLink(hash, focus = false) {
  if (hash === '#timer') hash = '#progression';
  if (hash === '#katalog') hash = '#ausgaben';
  const index = examples.findIndex(item => '#' + item.id === hash);
  if (index < 0) return;
  selectCase(index);
  if (focus) choices[index].focus({preventScroll:true});
  document.getElementById('arbeitsweise').scrollIntoView();
}
document.querySelectorAll('.detail').forEach(link => link.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  showCaseLink(link.hash, true);
}));
addEventListener('hashchange', () => showCaseLink(location.hash));
showCaseLink(location.hash);

const dialog = document.querySelector('dialog');
const movie = dialog.querySelector('.movie-stage');
const currentDevice = movie.querySelector('.movie-current');
const currentImage = currentDevice.querySelector('img');
const sideButtons = [...movie.querySelectorAll('.movie-side')];
const movieName = dialog.querySelector('.movie-name');
const movieTitle = dialog.querySelector('h2');
const movieCaption = dialog.querySelector('p');
const timeline = dialog.querySelector('.timeline');
const play = dialog.querySelector('[data-play]');
const duration = 4200;
timeline.style.setProperty('--duration', duration + 'ms');
let sequence = [];
let frame = 0;
let timer;

function pauseMovie() {
  clearTimeout(timer);
  timer = undefined;
  timeline.classList.remove('running');
  setIcon(play, 'play');
  play.setAttribute('aria-label', 'Abspielen');
}

function playMovie() {
  clearTimeout(timer);
  timeline.classList.add('running');
  setIcon(play, 'pause');
  play.setAttribute('aria-label', 'Pausieren');
  timer = setTimeout(() => {
    if (frame + 1 === sequence.length) {
      pauseMovie();
    } else {
      displayFrame(frame + 1);
      playMovie();
    }
  }, duration);
}

function displayFrame(index) {
  const direction = index < frame ? -1 : 1;
  frame = (sequence.length + index) % sequence.length;
  const item = sequence[frame];
  dialog.className = item.theme;
  movieName.textContent = item.app + ' · ' + (frame + 1) + ' / ' + sequence.length;
  movieTitle.textContent = item.title;
  movieCaption.textContent = item.caption;
  currentImage.src = item.src;
  currentImage.alt = item.app + ' · ' + item.title;
  markCurrent(timeline.children, timeline.children[frame]);
  reveal(currentDevice, {opacity:.4, translate:direction * 38 + '% 0', scale:'.83', rotate:direction * 6 + 'deg'}, 620);
  reveal(movieTitle.parentElement, {opacity:0, translate:'0 9px'}, 430);
  sideButtons.forEach((side, i) => {
    const neighbor = sequence[(frame + (i ? 1 : -1) + sequence.length) % sequence.length];
    const device = side.querySelector('.device');
    device.className = 'device ' + neighbor.theme;
    device.querySelector('img').src = neighbor.src;
    side.setAttribute('aria-label', 'Zu ' + neighbor.app + ' · ' + neighbor.title);
    reveal(device, {opacity:.25, translate:direction * 45 + '% 0', scale:'.9'}, 650);
  });
  if (sequence !== allScreens) item.sync();
}

function browse(step) {
  pauseMovie();
  displayFrame(frame + step);
}
function openMovie(items, index, auto) {
  sequence = items;
  timeline.replaceChildren(...items.map((item, i) => {
    const button = document.createElement('button');
    button.setAttribute('aria-label', item.app + ' · ' + item.title);
    button.title = button.getAttribute('aria-label');
    button.addEventListener('click', () => {
      pauseMovie();
      displayFrame(i);
    });
    return button;
  }));
  dialog.showModal();
  displayFrame(index);
  if (auto) playMovie();
}

sideButtons.forEach((side, i) => side.addEventListener('click', () => browse(i ? 1 : -1)));
dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', pauseMovie);
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
play.addEventListener('click', () => {
  if (timer) return pauseMovie();
  if (frame === sequence.length - 1) displayFrame(0);
  playMovie();
});
onSwipe(movie, browse);
onArrows(dialog, browse);
for (const button of movie.querySelectorAll('[data-step]')) {
  button.addEventListener('click', () => browse(Number(button.dataset.step)));
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseMovie();
});

function galleryFor(project) {
  const gallery = project.querySelector('.gallery');
  const stage = gallery.querySelector('.stage');
  const focus = stage.querySelector('.focus');
  const secondary = stage.querySelector('.secondary');
  const links = [...gallery.querySelectorAll('.shots a')];
  const controls = gallery.querySelector('.controls');
  const caption = document.createElement('p');
  caption.className = 'gallery-caption';
  caption.setAttribute('aria-live', 'polite');
  controls.after(caption);
  const start = project.querySelector('[data-show]');
  let current = 0;

  const items = links.map((link, index) => ({
    app: project.querySelector('h3').textContent,
    theme: ['fit','books','medi'].find(theme => project.classList.contains(theme)),
    title: link.textContent,
    caption: link.dataset.caption,
    src: link.href,
    sync: () => select(index)
  }));

  function select(index) {
    current = (items.length + index) % items.length;
    const item = items[current];
    const next = items[(current + 1) % items.length];
    const image = focus.querySelector('img');
    image.src = focus.href = item.src;
    image.alt = item.app + ' · ' + item.title;
    focus.setAttribute('aria-label', image.alt + ' vergrößern');
    secondary.querySelector('img').src = secondary.href = next.src;
    secondary.setAttribute('aria-label', 'Weiter zu ' + next.title);
    controls.querySelector('strong').textContent = item.title;
    controls.querySelector('span').textContent = (current + 1) + ' / ' + items.length;
    caption.textContent = item.caption;
    markCurrent(links, links[current]);
    if (!dialog.open) reveal(focus, {translate:'7% 0', opacity:.52, scale:'.95'}, 440);
  }
  function change(step) { select(current + step); }
  function replaceClick(anchor, run) {
    anchor.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      run();
    });
  }
  onSwipe(stage, change);
  onArrows(gallery, change);
  links.forEach((link, index) => replaceClick(link, () => select(index)));
  caption.textContent = items[0].caption;
  markCurrent(links, links[0]);
  for (const button of controls.querySelectorAll('button')) {
    button.addEventListener('click', () => change(Number(button.dataset.step)));
  }
  controls.hidden = false;
  replaceClick(secondary, () => change(1));
  if (dialog.showModal) {
    replaceClick(focus, () => openMovie(items, current, false));
    start.hidden = false;
    start.addEventListener('click', () => openMovie(items, 0, true));
  }
  return items;
}

const projects = [...document.querySelectorAll('.project')];
const allScreens = projects.flatMap(galleryFor);
const tour = document.querySelector('[data-tour]');
if (dialog.showModal) {
  tour.hidden = false;
  tour.addEventListener('click', () => openMovie(allScreens, 0, true));
}

const entrance = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const block = entry.target;
    block.classList.add('in-view');
    reveal(block, {opacity: .3, translate: '0 32px'}, 800);
    for (const device of block.querySelectorAll('.device')) {
      const side = device.classList.contains('focus') ? -1 : 1;
      reveal(device, {scale: '.81', translate: -38 * side + '% 12%', rotate: -side * 10 + 'deg'}, 1050, 130);
    }
    entrance.unobserve(block);
  }
}, {threshold: .09});
for (const block of [...projects, cases, document.querySelector('.about')]) entrance.observe(block);
