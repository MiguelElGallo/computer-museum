import { createTape } from './tape.js';
import { createFloppy } from './floppy.js';
import { createHdd } from './hdd.js';
import * as atari from './game.js';
import * as c64 from './coast.js';
import * as amiga from './skywake.js';
import * as dtk from './volt.js';

export const games = { atari, c64, amiga, dtk };

// The visitor, WAV download and Blender demonstration use the same media.
export function createMedia(machine, options) {
  const { payload } = games[machine];
  if (machine === 'atari') return createTape(payload, options);
  if (machine === 'dtk') return createHdd(payload);
  return createFloppy(machine, payload);
}
