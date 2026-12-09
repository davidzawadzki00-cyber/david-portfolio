import './pigeon.css';

const ledges = [...document.querySelectorAll([
  '#animation-player',
  '.film-cover',
  '#film .screen video',
  '#web figure img',
  '.train-viewport',
  '.about-image',
  '#contact',
].join(', '))];
const navigation = document.querySelector('.navigation');
const footerLinks = document.querySelector('.footer-links');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const bird = document.createElement('canvas');
bird.width = 128;
bird.height = 96;
bird.className = 'portfolio-pigeon';
bird.hidden = true;
bird.setAttribute('aria-hidden', 'true');

const ctx = bird.getContext('2d');

function addPigeon() {
  const toggle = document.createElement('button');
  toggle.type = 'button';
  footerLinks.append(toggle);
  document.body.append(bird);

  let perch = null;
  let paused = false;
  let timer = 0;
  let flightFrame = 0;
  let layoutFrame = 0;

  const flightCeiling = () => Math.max(0, navigation?.getBoundingClientRect().bottom ?? 0) + 50;

  function availablePerches() {
    const top = flightCeiling();
    const width = document.documentElement.clientWidth;

    return ledges.flatMap(ledge => {
      const { top: y, left, right, width: ledgeWidth } = ledge.getBoundingClientRect();
      if (ledgeWidth < 80 || y < top || y > innerHeight - 20) return [];

      return [1, -1].map(side => ({
        ledge,
        side,
        y,
        x: Math.max(31, Math.min(width - 31, side === 1 ? left + 22 : right - 22)),
      }));
    });
  }

  function move(x, y, direction, wing = null) {
    bird.style.transform = `translate(${x}px, ${y}px) translate(-50%, -93.75%) scaleX(${direction})`;
    drawPigeon(wing);
  }

  function fly() {
    const perches = availablePerches();
    const start = perches.find(spot => spot.ledge === perch.ledge && spot.side === perch.side);
    if (!start) return syncPerch();

    const choices = perches.filter(spot => Math.hypot(spot.x - start.x, spot.y - start.y) > 90);
    if (!choices.length) return;

    const end = choices[Math.floor(Math.random() * choices.length)];
    const direction = end.x < start.x ? -1 : 1;
    const distance = Math.hypot(end.x - start.x, end.y - start.y);
    const duration = Math.min(2300, 850 + distance * 1.15);
    const lift = Math.min(Math.min(start.y, end.y) - flightCeiling(), 35 + Math.random() * 70);
    const started = performance.now();

    function frame(now) {
      const t = Math.min(1, (now - started) / duration);
      const travel = t * t * (3 - 2 * t);
      const x = start.x + (end.x - start.x) * travel;
      const y = start.y + (end.y - start.y) * travel - lift * Math.sin(Math.PI * t);

      if (t < 1) {
        move(x, y, direction, .27 + Math.sin((now - started) / 27) * .48);
        flightFrame = requestAnimationFrame(frame);
      } else {
        perch = end;
        move(end.x, end.y, end.side);
        scheduleFlight();
      }
    }

    flightFrame = requestAnimationFrame(frame);
  }

  function scheduleFlight() {
    if (!paused && !reducedMotion.matches) {
      timer = setTimeout(fly, 4600 + Math.random() * 4200);
    }
  }

  function syncPerch() {
    cancelAnimationFrame(layoutFrame);
    layoutFrame = 0;
    clearTimeout(timer);
    cancelAnimationFrame(flightFrame);
    toggle.textContent = paused ? 'Resume pigeon' : 'Pause pigeon';
    toggle.hidden = reducedMotion.matches;

    const perches = document.hidden || document.fullscreenElement ? [] : availablePerches();
    const previous = perches.find(spot => spot.ledge === perch?.ledge && spot.side === perch?.side);
    perch = previous ?? perches[1] ?? null;
    bird.hidden = !perch;

    if (perch) {
      move(perch.x, perch.y, perch.side);
      scheduleFlight();
    }
  }

  function updateOnFrame() {
    if (!layoutFrame) layoutFrame = requestAnimationFrame(syncPerch);
  }

  toggle.addEventListener('click', () => {
    paused = !paused;
    syncPerch();
  });
  window.addEventListener('scroll', updateOnFrame, { passive: true });
  window.addEventListener('resize', updateOnFrame);
  window.addEventListener('load', updateOnFrame, { once: true });
  reducedMotion.addEventListener('change', syncPerch);
  document.addEventListener('visibilitychange', syncPerch);
  document.addEventListener('fullscreenchange', syncPerch);
  const layout = new ResizeObserver(updateOnFrame);
  layout.observe(document.body);
  ledges.forEach(ledge => layout.observe(ledge));
  syncPerch();
}

function shape(path, fill) {
  ctx.fillStyle = fill;
  ctx.fill(path);
}

const shapes = {
  feet: new Path2D('M29 37L31 44M36 37L38 44M27 45L34 45M35 45L42 45'),
  tail: new Path2D('M23 29L5 37Q3 39 7 40L27 37L31 32Z'),
  body: new Path2D('M14 32Q18 24 30 23Q35 22 37 17L48 19Q49 28 44 35Q38 41 28 39Q20 38 14 34Z'),
  neck: new Path2D('M34 24Q35 20 37 15L48 15Q50 22 45 28Q40 29 34 24Z'),
  head: new Path2D('M36 16Q36 7 44 7Q51 7 53 14Q52 21 44 22Q38 22 36 16Z'),
  beak: new Path2D('M50 13L57 16L50 18Z'),
  cere: new Path2D('M49 13Q52 12 53 14L51 16L49 16Z'),
  foldedWing: new Path2D('M39 27Q36 21 28 24Q20 26 12 34Q20 37 29 34Q37 33 39 27Z'),
  foldedBars: new Path2D('M30 25Q30 29 25 34M25 26Q25 30 20 35'),
  openWing: new Path2D('M0 3Q-12 6 -23 -5Q-26 -11 -24 -15Q-22 -17 -19 -13Q-14 -8 -5 -7Q3 -6 4 0Z'),
  openBars: new Path2D('M-17 -12Q-20 -8 -21 -4M-12 -9Q-15 -6 -16 -2'),
};

function drawPigeon(wing) {
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, 64, 48);
  ctx.lineCap = 'round';

  if (wing === null) {
    ctx.strokeStyle = '#a96065';
    ctx.lineWidth = 1.6;
    ctx.stroke(shapes.feet);
  }
  shape(shapes.tail, '#434851');
  shape(shapes.body, '#949ba2');
  shape(shapes.neck, '#55776c');
  shape(shapes.head, '#626b76');
  shape(shapes.beak, '#343842');
  shape(shapes.cere, '#cdd0c9');
  ctx.beginPath();
  ctx.arc(47, 13, 2, 0, Math.PI * 2);
  ctx.fillStyle = '#d99653';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(47.4, 13, .95, 0, Math.PI * 2);
  ctx.fillStyle = '#28292c';
  ctx.fill();

  ctx.save();
  if (wing !== null) {
    ctx.translate(35, 27);
    ctx.rotate(wing);
  }
  shape(wing === null ? shapes.foldedWing : shapes.openWing, '#78818a');
  ctx.strokeStyle = '#464c56';
  ctx.lineWidth = 1.5;
  ctx.stroke(wing === null ? shapes.foldedBars : shapes.openBars);
  ctx.restore();
}

if (ctx && ledges.length && footerLinks) addPigeon();
