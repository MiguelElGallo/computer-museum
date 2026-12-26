import { createAdventure } from './se-screen.js';
import { createTerminal } from './kaypro.js';
import { createBasic } from './mbasic.js';

// Keep a native input so the on-screen keyboard, paste, and accessibility
// controls work while the CRT displays the same line.
export function commandPrompt(form, log) {
  const input = form.querySelector('input');
  const choices = form.querySelector('#storyChoices');
  let terminal, basic, story, history, position, draft;
  const focus = () => input.focus({ preventScroll: true });
  const clean = (line) =>
    line
      .replace(/[“”]/g, '"')
      .replace(/[‘’]/g, "'")
      .replace(/\u00a0/g, ' ');

  function sync() {
    if (story) {
      log.textContent = story.log;
      const commands = story.suggestions;
      for (const [i, button] of Array.from(choices.children).entries()) button.textContent = commands[i];
      return;
    }
    input.placeholder = basic.waiting ? 'Enter a value' : 'Try PRINT 6*7';
    log.textContent = terminal.lines.join('\n');
  }

  function run(line) {
    if (!story && !basic) return;
    terminal?.write(line);
    if (!basic?.waiting && line && line !== history.at(-1)) {
      history.push(line);
      if (history.length > 50) history.shift();
    }
    (story ?? basic).submit(line);
    input.value = draft = '';
    position = history.length;
    sync();
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    run(clean(input.value));
    focus();
  };
  choices.onclick = (e) => {
    if (!e.target.matches('button')) return;
    run(e.target.textContent);
    // Touch users can finish the whole story without the software keyboard.
    if (matchMedia('(pointer: fine)').matches) focus();
  };
  input.onkeydown = (e) => {
    if (e.isComposing || (!basic && !story)) return;
    if (
      e.key === 'Escape' ||
      (e.ctrlKey && e.code === 'KeyC' && input.selectionStart === input.selectionEnd)
    ) {
      e.preventDefault();
      basic?.break();
      position = history.length;
      input.value = draft = '';
      sync();
    } else if (['ArrowUp', 'ArrowDown'].includes(e.key) && !basic?.waiting) {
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
    start(mode) {
      const reading = mode === 'story';
      choices.hidden = !reading;
      form.setAttribute('aria-label', reading ? 'The Long Tide' : 'BASIC-80');
      form.querySelector('label').textContent = reading ? '>' : 'BASIC';
      input.setAttribute('aria-label', reading ? 'Story command' : 'BASIC command or input');
      input.maxLength = reading ? 64 : 255;
      log.setAttribute('aria-label', reading ? 'The Long Tide' : 'Kaypro terminal');
      if (reading) {
        story = createAdventure();
        input.placeholder = 'Try TUNE or HELP';
      } else {
        terminal = createTerminal();
        basic = createBasic(terminal.write);
      }
      history = [];
      position = 0;
      input.value = draft = '';
      sync();
    },
    reset() {
      input.blur();
      form.hidden = true;
      terminal = basic = story = history = null;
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
      if (story) story.draw(ctx, now, clean(input.value));
      else terminal.draw(ctx, clean(input.value), now);
    },
  };
}
