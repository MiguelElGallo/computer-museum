import './style.css';
import './gallery.css';
import { rooms, asset, prepareViews, createTransport } from './rooms.js';
import { createFloppy } from './floppy.js';
import { createTape, encodeWav } from './tape.js';
import { createGame, payload } from './game.js';
import { createDisplay, fittings } from './display.js';
import { createSound } from './sound.js';

const $ = (sel) => document.querySelector(sel);
const all = (sel) => Array.from(document.querySelectorAll(sel));
const body = document.body,
  glass = $('#glass'),
  scene = $('#scene'),
  orbit = $('#orbit');
let display, machine, room, preloads, driveState, cuts, photo;
const deck = fittings(scene, glass, all('#reels canvas'), $('#piano'));
const transport = createTransport(scene);
const audio = createSound();
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const notes = $('dialog');
let camera = 'desk',
  mode = 'ready',
  viewer,
  sequence = 0,
  automatic = false;
let pendingPress = false,
  pressed = false;
let game,
  tape,
  elapsed = 0,
  motor = 0,
  keyHeld = false,
  finger = false,
  noticeTimer;
function route() {
  const id = location.hash.slice(1);
  const old = machine;
  cancelAnimationFrame(animation);
  machine = Object.hasOwn(rooms, id) ? id : null;
  room = rooms[machine];
  sequence++;
  clearTimeout(noticeTimer);
  $('#notice').hidden = true;
  notes.close();
  audio.stop();
  viewer?.dispose();
  viewer = null;
  camera = 'desk';
  scene.hidden = false;
  orbit.hidden = true;
  photo = null;
  tape = driveState = game = null;
  automatic = pendingPress = keyHeld = finger = pressed = false;
  mode = 'ready';
  elapsed = motor = 0;
  body.classList.remove('playing');
  body.dataset.room = machine || 'rooms';
  $('#exhibit').hidden = $('#back').hidden = $('#info').hidden = $('.divider').hidden = !room;
  $('#gallery').hidden = $('#museum').hidden = !!room;
  transport(machine, null, 0);
  updateLabels();
  window.scrollTo(0, 0);
  if (!room) {
    document.title = 'Computer Museum · Choose a room';
    for (const img of all('[data-portrait]'))
      if (!img.src) img.src = asset(img.dataset.portrait + '-room.webp');
    if (old) $('#gallery a[href="#' + old + '"]').focus({ preventScroll: true });
    announce('Choose a room.');
    return;
  }
  document.title = room.name + ' · Computer Museum';
  $('.intro h1').textContent = $('#notesHeading').textContent = room.name;
  $('.intro').setAttribute('aria-label', room.name);
  $('.intro .spec span').textContent = room.year;
  $('.intro .spec').lastChild.textContent = room.spec;
  $('#load span').textContent = room.action;
  $('#formatDetail').textContent = room.detail;
  $('#eject span').textContent = 'Reset ' + room.short;
  $('[data-angle=deck] span').textContent = room.angle;
  $('#piano').setAttribute(
    'aria-label',
    machine === 'atari' ? 'Press the recorder’s Play key' : room.action,
  );
  $('#progress').setAttribute('aria-label', 'Loading from ' + room.medium);
  for (const use of all(
    '.tape-label use, [data-angle=deck] use, #progress div:first-child use, #download use',
  ))
    use.setAttribute('href', '#i-' + room.icon);
  for (const name of Object.keys(rooms)) $('#notes-' + name).hidden = name !== machine;
  display = createDisplay(glass, machine);
  display.draw('ready', 0, null, 0);
  deck.room(room.views);
  deck.set('desk');
  deck.turn(0);
  preloads = prepareViews(machine);
  showPhoto();
  $('#stage').focus({ preventScroll: true });
  announce(room.name + '. Ready to load Star Run.');
  animation = requestAnimationFrame(frame);
}

function picture(view) {
  if (view === 'play') return view;
  if (machine === 'atari') return view === 'deck' && pressed ? 'pressed' : view;
  if (driveState?.game >= 0.97 && elapsed >= 0.873) return view + '-loaded';
  if (driveState?.os >= 0.97) return view + '-boot';
  return view;
}
function showPhoto() {
  const animate = driveState && camera === 'deck' && !reduced.matches;
  transport(machine, animate ? preloads : null, elapsed);
  if (camera === 'orbit') return;
  const next = preloads[picture(camera)];
  if (next === photo) return;
  photo = next;
  $('#photo').src = photo.src;
  $('#photo').alt = room[camera] || 'Front of the Sony Trinitron television';
}

function announce(text) {
  $('#status').textContent = text;
}
function notice(text) {
  clearTimeout(noticeTimer);
  $('#notice').hidden = false;
  $('#notice').textContent = text;
  noticeTimer = setTimeout(() => ($('#notice').hidden = true), 3600);
}
function icon(button, name, label) {
  button.querySelector('use').setAttribute('href', '#i-' + name);
  button.setAttribute('aria-label', label);
  button.title = label;
}
function updateLabels() {
  $('#progress').hidden = mode !== 'loading';
  $('#gameTools').hidden = mode !== 'game';
  $('#explore').hidden = camera !== 'orbit';
  $('#piano').disabled = mode !== 'ready';
  if (mode === 'game' && camera === 'deck') {
    $('#gameTools .hint').textContent = 'Choose Screen to play Star Run';
  } else {
    $('#gameTools .hint').innerHTML = 'Hold <kbd>Space</kbd> or touch the screen to rise';
  }
  body.dataset.mode = mode;
  body.dataset.view = camera;
  for (const el of all('[data-angle]')) el.setAttribute('aria-pressed', el.dataset.angle === camera);
}
async function setView(next) {
  const request = ++sequence;
  if (next === camera) {
    $('#notice').hidden = true;
    return;
  }
  if (next === 'orbit') {
    notice('Opening 3D view…');
    try {
      orbit.hidden = false;
      orbit.style.visibility = 'hidden';
      const { createOrbit } = await import('./orbit.js');
      if (request !== sequence) return;
      const result = await createOrbit(orbit, glass, machine);
      if (request !== sequence) {
        result.dispose();
        return;
      }
      viewer = result;
      orbit.style.visibility = '';
      $('#notice').hidden = true;
    } catch (error) {
      if (request !== sequence) return;
      orbit.hidden = true;
      notice('3D needs WebGL 2. The camera views are still available.');
      console.warn('3D viewer unavailable', error);
      return;
    }
  } else {
    try {
      await preloads[picture(next)].decode();
    } catch {
      if (request !== sequence) return;
      notice('Camera image unavailable. Reload to try again.');
      return;
    }
    if (request !== sequence) return;
    viewer?.dispose();
    viewer = null;
    orbit.hidden = true;
  }
  camera = next;
  scene.hidden = !!viewer;
  updateLabels();
  if (!viewer) {
    showPhoto();
    deck.set(next);
    deck.light(driveState);
    deck.turn(motor);
    if (!reduced.matches) {
      scene.animate(
        [
          { opacity: 0.4, scale: 1.027 },
          { opacity: 1, scale: 1 },
        ],
        {
          duration: 440,
          easing: 'cubic-bezier(.2,.8,.25,1)',
        },
      );
    }
  }
}

function ready() {
  audio.stop();
  automatic = pendingPress = keyHeld = finger = pressed = false;
  game = driveState = null;
  deck.light(null);
  showPhoto();
  elapsed = motor = 0;
  mode = 'ready';
  body.classList.remove('playing');
  setView('desk');
  updateLabels();
  deck.turn(0);
  announce('Ready to load Star Run.');
}

function chosenMedia() {
  if (machine !== 'atari') return createFloppy(machine, payload);
  return createTape(payload, { fullLeader: $('#timing').checked });
}

async function start() {
  if (!room || mode !== 'ready') return;
  tape = chosenMedia();
  elapsed = 0;
  mode = 'loading';
  automatic = !reduced.matches && camera !== 'orbit';
  updateLabels();
  cuts = [...room.cuts];
  announce('Loading Star Run from ' + room.medium + '.');
  if (automatic) setView('deck');
  if (!(await audio.play(tape))) notice('Audio unavailable. Loading silently.');
}

function loading() {
  elapsed = Math.min(tape.duration, audio.elapsed);
  const progress = tape.progress(elapsed);
  const { phase, block } = progress;
  if (machine !== 'atari') {
    driveState = progress;
    deck.light(progress);
    showPhoto();
  } else {
    const keyDown = elapsed >= 0.635 && elapsed < tape.duration - 0.25;
    if (keyDown !== pressed) {
      pressed = keyDown;
      showPhoto();
    }
    motor = Math.max(0, Math.min(elapsed - 0.8, tape.duration - 1.05));
    if (!reduced.matches) deck.turn(motor);
  }
  $('progress').value = elapsed / tape.duration;
  $('#clock').textContent = (tape.duration - elapsed).toFixed(1) + ' s';
  $('#phase').textContent =
    progress.label ??
    {
      start: 'Starting recorder',
      leader: 'Tape leader',
      data: 'Reading block ' + block + ' / ' + tape.blocks,
      gap: 'Between blocks',
      stop: 'End of tape',
      done: 'Loaded',
    }[phase];
  while (automatic && cuts.length && elapsed >= cuts[0][0]) setView(cuts.shift()[1]);
  if (phase === 'done') {
    audio.stop();
    try {
      game = createGame(display.game, tape.decode(), audio.fx);
      game.render();
      mode = 'game';
      if (!notes.open) $('#stage').focus({ preventScroll: true });
      updateLabels();
      setView('play');
      announce('Star Run loaded. Hold Space, the up arrow, or the screen to rise. Release to descend.');
    } catch {
      ready();
      notice('Read error. Load the ' + room.medium + ' again.');
    }
  }
}

let animation,
  previous = performance.now(),
  previousDraw = 0;
function frame(now) {
  const dt = Math.max(0, Math.min(0.1, (now - previous) / 1000));
  previous = now;
  if (mode === 'loading') loading();
  if (mode === 'game') {
    const before = game.state;
    const paused = notes.open || camera === 'deck' || camera === 'orbit';
    if (!paused) game.update(dt, keyHeld || finger || pendingPress);
    pendingPress = false;
    if (game.state !== before) {
      body.classList.toggle('playing', game.state === 'flying');
      announce(
        game.state === 'crash' ? 'Crash. Score ' + game.score + '. Press to fly again.' : 'Flying.',
      );
    }
    if (!paused) game.render();
  }
  if ((mode === 'game' && camera !== 'orbit') || now - previousDraw > 33) {
    display.draw(mode, elapsed, tape, now);
    previousDraw = now;
  }
  viewer?.update(
    reduced.matches ? 0 : motor,
    mode === 'loading' && elapsed > 0.63 && elapsed < tape.duration - 0.25,
    driveState,
    elapsed,
  );
  animation = requestAnimationFrame(frame);
}

// Keyboard visitors keep native button focus. A mouse click must not bind
// the next Space press to a view or sound control during play.
document.addEventListener(
  'click',
  (e) => {
    if (e.detail > 0) e.target.closest('button')?.blur();
  },
  true,
);
for (const button of all('[data-angle]'))
  button.onclick = () => {
    automatic = false;
    setView(button.dataset.angle);
  };
$('#load').onclick = $('#piano').onclick = start;
$('#eject').onclick = $('#stop').onclick = ready;
$('#reset').onclick = () => viewer?.reset();
$('#sound').onclick = () => {
  const muted = audio.toggle();
  icon($('#sound'), muted ? 'off' : 'sound', muted ? 'Enable sound' : 'Mute sound');
};
$('#info').onclick = () => {
  pendingPress = keyHeld = finger = false;
  notes.showModal();
};
$('#close').onclick = () => notes.close();
notes.onclick = (e) => {
  if (e.target !== notes) return;
  const r = notes.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    notes.close();
};
$('#download').onclick = () => {
  const url = URL.createObjectURL(new Blob([encodeWav(chosenMedia())], { type: 'audio/wav' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Star Run - ' + room.name + ' ' + room.angle.toLowerCase() + '.wav';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};
$('#expand').hidden = !document.fullscreenEnabled;
$('#expand').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    notice('Fullscreen is unavailable in this window.');
  }
};
document.addEventListener('fullscreenchange', () => {
  const active = !!document.fullscreenElement;
  icon($('#expand'), active ? 'min' : 'max', active ? 'Exit fullscreen' : 'Enter fullscreen');
});

window.addEventListener('keydown', (e) => {
  if (!room || notes.open || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.code === 'Escape' && !document.fullscreenElement) {
    if (mode === 'loading') ready();
    else if (camera !== 'desk') setView('desk');
    return;
  }
  if (!['Space', 'ArrowUp'].includes(e.code)) return;
  if (
    mode === 'game' &&
    camera !== 'deck' &&
    camera !== 'orbit' &&
    !(e.code === 'Space' && e.target.matches('button:focus-visible,a:focus-visible'))
  ) {
    e.preventDefault();
    keyHeld = pendingPress = true;
  } else if (mode === 'ready' && e.code === 'Space' && !e.target.matches('button,a') && !e.repeat) {
    e.preventDefault();
    start();
  }
});
window.addEventListener('keyup', (e) => {
  if (['Space', 'ArrowUp'].includes(e.code)) keyHeld = false;
});
window.addEventListener('blur', () => (pendingPress = keyHeld = finger = false));
$('#stage').addEventListener('pointerdown', (e) => {
  if (camera === 'orbit' || camera === 'deck' || e.button !== 0) return;
  if (mode === 'game') {
    finger = pendingPress = true;
    $('#stage').setPointerCapture(e.pointerId);
  } else if (e.target === glass && camera === 'desk') {
    automatic = false;
    setView('play');
  }
});
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  window.addEventListener(event, () => (finger = false));
}
window.addEventListener('hashchange', route);
route();
