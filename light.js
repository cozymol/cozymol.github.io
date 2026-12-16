// Lichtbahnen und Geräte bewegen sich nur im sichtbaren Einstieg.
(() => {
  const canvas = document.querySelector('#silk');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const hero = canvas.parentElement;
  const preview = hero.querySelector('.showcase');
  const stage = hero.querySelector('.arrangement');
  const motionButton = hero.querySelector('.motion');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const viewer = document.querySelector('dialog');
  let paused = preference.matches;
  let visible = true;
  let frameId;
  let width, height, mid, span;
  let lastTime = 0;
  let phase = 0;
  let targetX = 0, targetY = 0, dx = 0, dy = 0;
  const stars = Array.from({length: 320}, () => ({
    x: Math.random(), y: Math.random(), size: .28 + Math.random() ** 3 * 1.25, offset: Math.random() * 6.28
  }));

  function resize() {
    width = hero.clientWidth;
    height = hero.clientHeight;
    const pixelRatio = Math.min(1.7, devicePixelRatio, 2200 / width);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    mid = preview.getBoundingClientRect().top - hero.getBoundingClientRect().top + stage.clientHeight * .52;
    span = width > 870 ? height : stage.clientHeight * 1.3;
    paint();
  }

  function ribbon(group) {
    const isBlue = group === 0;
    const swing = Math.sin(phase * .73 + group * 2.6);
    const color = ctx.createLinearGradient(0, 0, width, 0);
    color.addColorStop(0, isBlue ? '#5889ff90' : '#7759ff00');
    color.addColorStop(.24, '#555cff39');
    color.addColorStop(.44, isBlue ? '#5986ffd5' : '#ab70ff9e');
    color.addColorStop(.58, isBlue ? '#81ceff' : '#b5a7ff');
    color.addColorStop(.84, '#9d71ff');
    color.addColorStop(.99, isBlue ? '#b293ff' : '#fe86de');
    ctx.strokeStyle = color;
    function trace(t) {
      const sway = .04 * Math.sin(phase + 2.7 * t) + dy * .03;
      const shift = .04 * swing + dx * .025;
      ctx.beginPath();
      ctx.moveTo(-.09, .16 + .26 * t + .06 * group + sway);
      ctx.bezierCurveTo(.12, .68 - t * .17, .35 + shift, .24 + t * .32 + sway, .57, .07 + t * .11 + .105 * group);
      ctx.bezierCurveTo(.76 + shift, -.2 - .7 * t, .85, .17 + t * .68 - .65 * group + sway, 1.1, -.48 + t * .28 + .13 * group);
    }
    for (let i = 0; i < 5; i++) {
      trace(.28 + group * .11);
      ctx.globalAlpha = [.023,.045,.095,.15,.62][i];
      ctx.lineWidth = [.22,.1,.047,.015,.0016][i];
      ctx.stroke();
    }
    for (let i = 0; i < 94; i++) {
      const t = i / 93;
      trace(t);
      ctx.lineWidth = (i % 11 === 0 ? 1.45 : .66) / span;
      ctx.globalAlpha = .13 + .55 * Math.pow(Math.cos((t - .28 - group * .11) * 2), 8) + .09 * Math.sin(i * 35);
      ctx.stroke();
    }
  }

  function paint() {
    ctx.clearRect(0,0,width,height);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#b2caff';
    for (const star of stars) {
      const x = star.x * width + dx * star.size * 8;
      const y = mid + (star.y - .5) * span + 5 * Math.sin(phase * .9 + star.offset);
      ctx.globalAlpha = (.22 + .18 * Math.sin(phase + star.offset)) * (.25 + star.x);
      ctx.beginPath();
      ctx.arc(x, y, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
    const haze = ctx.createRadialGradient(width * .78, mid, 0, width * .78, mid, span * .59);
    haze.addColorStop(0, '#3859ff55');
    haze.addColorStop(.57, '#583aea26');
    haze.addColorStop(1, '#4a25d400');
    ctx.fillStyle = haze;
    ctx.globalAlpha = .86 + Math.sin(phase * 2) * .14;
    ctx.fillRect(0,0,width,height);
    ctx.translate(0,mid);
    ctx.scale(width,span);
    ribbon(0);
    ribbon(1);
    ctx.restore();
  }

  function animate(now) {
    frameId = requestAnimationFrame(animate);
    if (now - lastTime < 30) return;
    phase += Math.min(65, now - lastTime) * .00053;
    lastTime = now;
    dx += (targetX - dx) * .09;
    dy += (targetY - dy) * .09;
    stage.style.translate = dx * 9 + 'px ' + (dy * 6 + Math.sin(phase * 2) * 5 + Math.min(1, scrollY / height) * (width > 870 ? 34 : 6)) + 'px';
    stage.style.setProperty('--x', dx * 8 + 'px');
    stage.style.setProperty('--y', dy * 6 + 'px');
    paint();
  }

  function refresh() {
    cancelAnimationFrame(frameId);
    if (paused) {
      stage.style.translate = '';
      stage.style.removeProperty('--x');
      stage.style.removeProperty('--y');
    } else if (visible && !document.hidden && !viewer.open) {
      frameId = requestAnimationFrame(animate);
    }
    motionButton.querySelector('span').textContent = paused ? 'Animation starten' : 'Animation pausieren';
    motionButton.querySelector('use').setAttribute('href', paused ? '#play' : '#pause');
    motionButton.setAttribute('aria-pressed', String(paused));
  }

  hero.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    targetX = event.clientX / width * 2 - 1;
    targetY = event.clientY / height * 2 - 1;
  });
  hero.addEventListener('pointerleave', () => { targetX = targetY = 0; });
  motionButton.hidden = false;
  motionButton.addEventListener('click', () => { paused = !paused; refresh(); });
  preference.addEventListener('change', () => { paused = preference.matches; refresh(); });
  document.addEventListener('visibilitychange', refresh);
  new MutationObserver(refresh).observe(viewer, {attributes:true, attributeFilter:['open']});
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; refresh(); }).observe(hero);
  new ResizeObserver(resize).observe(hero);
  resize();
  refresh();
})();
