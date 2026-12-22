// The hero's circle of chairs for phones and tablets: pictures rendered from the 3D chairs in hero-chairs.js, so
// nothing is drawn frame by frame. The ring seen from above turns on the graphics chip; the tilted ring stands still.
const ABOVE = '/chairs/above.webp', SHADOWS = '/chairs/shadows.webp', CHAIRS = '/chairs/chairs.webp';
const COUNT = 8, ABSENT = 4; // ABSENT: the seat that stays empty
const RATIO = 1.1074, CELL = [0.2164, 0.3504]; // tilted picture: width / height, and one chair's share of it
// Per chair: left and top of its picture, center of the face, width of the face (shares of the picture), stacking order
const SEATS = [[0.5007, 0.6017, 0.6033, 0.6425, 0.1395, 740], [0.703, 0.4099, 0.7912, 0.4809, 0.1347, 731], [0.6843, 0.162, 0.7769, 0.2693, 0.1287, 718], [0.4843, 0.005, 0.589, 0.1304, 0.1249, 710], [0.2239, 0.005, 0.3364, 0.1304, 0.1249, 710], [0.0246, 0.162, 0.1484, 0.2693, 0.1287, 718], [0.0052, 0.4099, 0.1342, 0.4809, 0.1347, 731], [0.2075, 0.6017, 0.3221, 0.6425, 0.1395, 740]];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, hero = document.querySelector('#k'), box = hero.querySelector('.ringbox'), stage = box.closest('.stage');
const two = stage.querySelector('.two'), one = stage.querySelector('.one'), counter = stage.querySelector('.ringcount'), faces = [...box.querySelectorAll('.sit')];
const here = Array(COUNT).fill(false); let touched = false;

const make = (tag, name, parent) => { const e = document.createElement(tag); e.className = name; parent.append(e); return e; };
const lite = document.createElement('div'); lite.className = 'lite'; lite.setAttribute('aria-hidden', 'true');
const above = make('div', 'above', lite), turning = make('img', '', above), ring = make('div', 'tilted', lite), shadows = make('img', '', ring);
turning.alt = shadows.alt = ''; turning.src = ABOVE; shadows.src = SHADOWS;
const chairs = SEATS.map((s, i) => { const c = make('i', 'chair', ring); make('b', '', c); c.style.cssText = `left:${s[0] * 100}%;top:${s[1] * 100}%;width:${CELL[0] * 100}%;height:${CELL[1] * 100}%;z-index:${s[5]};--x:${i / (COUNT - 1) * 100}%`; return c; });
box.prepend(lite);

// The tilted ring fills the space between the headline and the note at the bottom
function layout() {
  const w = stage.clientWidth, h = stage.clientHeight, size = 1.319 * Math.max(h * 1.32, w < 700 ? 0 : w * .98); above.style.width = above.style.height = size + 'px';
  const top = two.offsetTop + two.offsetHeight + 18, app = stage.querySelector('.roster'), wide = matchMedia('(min-width: 900px) and (orientation: landscape)').matches, bottom = wide ? one.offsetHeight - 44 : app.offsetTop - 6, width = Math.min(w * (wide ? .6 : .96), 760, (bottom - top) * RATIO), height = width / RATIO;
  const x = (w - width) / 2 - (wide ? w * .155 : 0), y = top + (bottom - top - height) * .35; ring.style.cssText = `left:${x}px;top:${y}px;width:${width}px;height:${height}px`;
  faces.forEach((f, i) => { const s = SEATS[i], d = s[4] * width; f.style.cssText = `width:${d}px;height:${d}px;z-index:${s[5]};transform:translate(${x + s[2] * width - d / 2}px,${y + s[3] * height - d / 2}px)`; });
}
function count() { if (window.heroCount) window.heroCount(here); }
function seat(i, on) { if (here[i] === on) return false; here[i] = on; chairs[i].classList.toggle('taken', on); faces[i].setAttribute('aria-pressed', String(on)); return true; }
// Once the second scene is on screen people arrive one by one, by themselves; they leave when the visitor goes back up
let timers = [], coming = false;
function arrive() {
  const on = (window.heroQ || 0) > .22; if (scrollY < 40) touched = false; if (on === coming) return; coming = on; timers.forEach(clearTimeout); timers = [];
  if (touched) return; const show = (i, v) => { if (!touched && seat(i, v)) count(); };
  for (let i = 0; i < COUNT; i++) if (!on) show(i, false); else if (i !== ABSENT) timers.push(setTimeout(show, calm ? 0 : 550 + (i * 3) % COUNT * 150, i, true));
}

faces.forEach((f, i) => { f.setAttribute('aria-pressed', 'false'); f.onclick = () => { touched = true; seat(i, !here[i]); count(); }; });
count(); layout(); arrive(); new ResizeObserver(layout).observe(stage); if (document.fonts) document.fonts.ready.then(layout);
addEventListener('scroll', () => requestAnimationFrame(arrive), { passive: true });

const ready = Promise.all([turning, shadows].map(e => e.decode().catch(() => {})));
window.ringWarm = () => ready; window.ringAttach = () => {}; hero.classList.remove('flat');
Promise.all([ready, window.introDone]).then(() => { lite.classList.add('on'); if (!calm) above.animate([{ scale: 1.45 }, { scale: 1 }], { duration: 1900, easing: 'cubic-bezier(.16, 1, .3, 1)' }); });
