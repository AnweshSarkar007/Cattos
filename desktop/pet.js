const root = '../.pet-work/miso/qa/frames/';
const image = document.querySelector('#miso');
const stage = document.querySelector('.pet-stage');
const frameCounts = { idle: 6, waving: 4, 'running-left': 8, 'running-right': 8 };
let state = 'idle';
let frame = 0;
let timer;
let pointerDown = null;

function setState(next) {
  state = frameCounts[next] ? next : 'idle';
  frame = 0;
  image.src = `${root}${state}/00.png`;
  const delay = state.startsWith('running') ? 105 : state === 'waving' ? 145 : 185;
  clearInterval(timer);
  timer = setInterval(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    frame = (frame + 1) % frameCounts[state];
    image.src = `${root}${state}/${String(frame).padStart(2, '0')}.png`;
  }, delay);
  stage.style.setProperty('--look-facing', '1');
}

Object.entries(frameCounts).forEach(([name, count]) => {
  for (let i = 0; i < count; i++) {
    const preload = new Image();
    preload.src = `${root}${name}/${String(i).padStart(2, '0')}.png`;
  }
});
setState('idle');
window.petDesktop.onState(setState);

window.petDesktop.onCursorPosition(({ x, y }) => {
  const nx = Math.max(-1, Math.min(1, x / 900));
  const ny = Math.max(-1, Math.min(1, y / 650));
  stage.style.setProperty('--look-x', `${nx * 10}px`);
  stage.style.setProperty('--look-y', `${ny * 6}px`);
  if (!state.startsWith('running')) stage.style.setProperty('--look-facing', nx < -0.1 ? '-1' : '1');
});

stage.addEventListener('pointerdown', event => {
  if (event.button !== 0) return;
  pointerDown = { x: event.screenX, y: event.screenY };
  stage.setPointerCapture(event.pointerId);
  window.petDesktop.startDrag();
});

stage.addEventListener('pointerup', event => {
  if (!pointerDown) return;
  const distance = Math.hypot(event.screenX - pointerDown.x, event.screenY - pointerDown.y);
  pointerDown = null;
  window.petDesktop.endDrag();
  if (distance < 8) window.petDesktop.click();
});

stage.addEventListener('pointercancel', () => {
  if (!pointerDown) return;
  pointerDown = null;
  window.petDesktop.endDrag();
});
