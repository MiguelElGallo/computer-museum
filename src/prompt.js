import { createTerminal } from './kaypro.js';
import { createBasic } from './mbasic.js';

// Keep a native input so the on-screen keyboard, paste, and accessibility
// controls work while the CRT displays the same line in phosphor green.
export function basicPrompt(form, log) {
  const input = form.querySelector('input');
  let terminal, basic, history, position, draft;
  const focus = () => input.focus({ preventScroll: true });
  const clean = (line) =>
    line
      .replace(/[“”]/g, '"')
      .replace(/[‘’]/g, "'")
      .replace(/\u00a0/g, ' ');

  function sync() {
    input.placeholder = basic.waiting ? 'Enter a value' : 'Try PRINT 6*7';
    log.textContent = terminal.lines.join('\n');
  }

  form.onsubmit = (e) => {
    e.preventDefault();
    if (!basic) return;
    const line = clean(input.value);
    terminal.write(line);
    if (!basic.waiting && line && line !== history.at(-1)) {
      history.push(line);
      if (history.length > 50) history.shift();
    }
    basic.submit(line);
    input.value = draft = '';
    position = history.length;
    sync();
    focus();
  };
  input.onkeydown = (e) => {
    if (e.isComposing || !basic) return;
    if (
      e.key === 'Escape' ||
      (e.ctrlKey && e.code === 'KeyC' && input.selectionStart === input.selectionEnd)
    ) {
      e.preventDefault();
      basic.break();
      position = history.length;
      input.value = draft = '';
      sync();
    } else if (['ArrowUp', 'ArrowDown'].includes(e.key) && !basic.waiting) {
      e.preventDefault();
      if (position === history.length) draft = input.value;
      position = Math.max(0, Math.min(history.length, position + (e.key === 'ArrowUp' ? -1 : 1)));
      input.value = history[position] ?? draft;
    }
  };

  // iPadOS keeps the layout viewport at full height with a keyboard open.
  // Fit the CRT and the input in the space still visible above the keyboard.
  const viewport = window.visualViewport;
  function fit() {
    const active =
      document.activeElement === input &&
      viewport &&
      viewport.height < innerHeight - 80 &&
      viewport.scale === 1;
    document.body.classList.toggle('typing', !!active);
    if (active) {
      document.body.style.setProperty('--visible-height', viewport.height + 'px');
      document.body.style.setProperty('--visible-top', viewport.offsetTop + 'px');
    }
  }
  input.addEventListener('focus', fit);
  input.addEventListener('blur', fit);
  viewport?.addEventListener('resize', fit);
  viewport?.addEventListener('scroll', fit);

  return {
    start() {
      terminal = createTerminal();
      basic = createBasic(terminal.write);
      history = [];
      position = 0;
      input.value = draft = '';
      sync();
    },
    reset() {
      input.blur();
      form.hidden = true;
      terminal = basic = history = null;
      input.value = log.textContent = '';
    },
    show(visible) {
      if (!visible) input.blur();
      form.hidden = !visible;
      if (visible && matchMedia('(pointer: fine)').matches && !document.querySelector('dialog[open]'))
        focus();
    },
    focus,
    key(e) {
      if (form.hidden || e.target.closest('button,a,input') || e.isComposing || e.key.length !== 1)
        return;
      // A hardware keyboard can type immediately after a view switch.
      e.preventDefault();
      focus();
      if (input.value.length < input.maxLength) input.value += e.key;
    },
    draw(ctx, now) {
      terminal.draw(ctx, clean(input.value), now);
    },
  };
}
