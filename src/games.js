import { createSE } from './se-boot.js';
import { createPerforma } from './performa.js';
import { createKaypro } from './kaypro.js';
import { createTape } from './tape.js';
import { createFloppy } from './floppy.js';
import { createCartridge } from './cartridge.js';
import * as ti from './firefly.js';
import { createHdd } from './hdd.js';
import * as atari from './game.js';
import * as c64 from './coast.js';
import * as amiga from './skywake.js';
import * as dtk from './volt.js';

export const games = { atari, c64, amiga, dtk, ti };

// The visitor, WAV download and Blender demonstration use the same media.
export function createMedia(machine, options) {
  if (machine === 'se') return createSE();
  if (machine === 'performa') return createPerforma();
  if (machine === 'kaypro') return createKaypro();
  const { payload } = games[machine];
  if (machine === 'atari') return createTape(payload, options);
  if (machine === 'dtk') return createHdd(payload);
  if (machine === 'ti') return createCartridge(payload);
  return createFloppy(machine, payload);
}
