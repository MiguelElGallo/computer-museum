import { createDesktop } from './mac-desktop.js';

// Only the front-on camera accepts Mac pointer input. Its raster is inset by
// the same 36×39 pixel margins as the boot screen inside the CRT canvas.
export function macSession(glass, stage) {
  let desktop, pointerId, needsDraw;
  const interactive = () => desktop && document.body.dataset.view === 'play';
  function changed() {
    needsDraw = true;
    const app = desktop.active;
    const name = app.charAt(0).toUpperCase() + app.slice(1);
    const detail =
      app === 'calculator'
        ? ' · ' + desktop.result
        : app === 'paint' && desktop.dirty
          ? ' · modified'
          : '';
    glass.setAttribute('aria-label', 'Macintosh desktop · ' + name + detail);
  }
  function pointer(e) {
    if (!interactive() || !e.isPrimary || (pointerId != null && e.pointerId !== pointerId)) return;
    const type = e.type.slice('pointer'.length);
    if (type === 'down') {
      if (e.button !== 0) return;
      e.preventDefault();
      stage.focus({ preventScroll: true });
      pointerId = e.pointerId;
      glass.setPointerCapture(pointerId);
    } else if (type === 'up' || type === 'cancel') pointerId = null;
    const rect = glass.getBoundingClientRect();
    const x = ((e.clientX - rect.left) * glass.width) / rect.width - 36;
    const y = ((e.clientY - rect.top) * glass.height) / rect.height - 39;
    desktop.pointer(type, x, y);
    needsDraw = true;
    if (type === 'down' || type === 'up') changed();
  }
  for (const name of ['down', 'move', 'up', 'cancel', 'leave'])
    glass.addEventListener('pointer' + name, pointer);
  function cancel() {
    if (pointerId != null) {
      desktop.pointer('cancel', 0, 0);
      pointerId = null;
      needsDraw = true;
    }
  }
  glass.addEventListener('lostpointercapture', cancel);
  window.addEventListener('blur', cancel);
  return {
    start() {
      desktop = createDesktop();
      changed();
    },
    reset() {
      if (!desktop) return;
      cancel();
      desktop = null;
      glass.setAttribute('aria-label', 'Macintosh color display');
    },
    key(e) {
      if (!interactive() || e.target.closest('button,a,input') || !desktop.key(e.key)) return false;
      changed();
      return true;
    },
    draw(ctx) {
      desktop.draw(ctx);
      needsDraw = false;
    },
    get changed() {
      return needsDraw;
    },
  };
}
