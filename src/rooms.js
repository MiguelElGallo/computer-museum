import { asset } from './asset.js';
import regions from './motion.json';
import c64Views from './c64-angles.json';
import amigaViews from './amiga-angles.json';
import seViews from './se-angles.json';
import performaViews from './performa-angles.json';
import kayproViews from './kaypro-angles.json';
import tiViews from './ti-angles.json';
import dtkViews from './dtk-angles.json';

export const rooms = {
  atari: {
    name: 'Atari 65XE',
    title: 'Star Run',
    short: 'Atari',
    year: 1985,
    spec: '8-bit home computer',
    medium: 'tape',
    icon: 'cassette',
    angle: 'Cassette',
    detail: 'Side A',
    action: 'Load from tape',
    desk: 'Atari 65XE with a 14-inch Sony Trinitron and a portable program recorder',
    deck: 'Compact cassette marked Star Run in the recorder',
    cuts: [[4.5, 'desk']],
  },
  c64: {
    name: 'Commodore 64',
    title: 'Coast 64',
    directional: true,
    short: 'C64',
    year: 1982,
    spec: '8-bit home computer',
    medium: 'disk',
    icon: 'floppy',
    angle: 'Drive',
    detail: '5¼-inch disk',
    action: 'Load from disk',
    desk: 'Commodore 64 with a Sony Trinitron and an external 1541-II floppy drive',
    deck: 'The 1541-II and its 5¼-inch floppy disks',
    cuts: [[1.8, 'desk']],
    views: c64Views,
  },
  amiga: {
    name: 'Amiga 500',
    title: 'Skywake',
    short: 'Amiga',
    year: 1987,
    spec: 'Commodore · Dual drives',
    medium: 'disk',
    icon: 'disk',
    angle: 'Drives',
    detail: '3½-inch disk',
    action: 'Boot & load game',
    desk: 'Commodore Amiga 500 with a Sony Trinitron, mouse, and two 3½-inch floppy drives',
    deck: 'The internal DF0 drive for Workbench and external DF1 for Skywake',
    cuts: [
      [1.85, 'desk'],
      [5.45, 'deck'],
      [7.25, 'desk'],
    ],
    views: amigaViews,
  },
  dtk: {
    name: 'DTK Tech-1230',
    title: 'Volt',
    directional: true,
    short: 'DTK',
    year: 1989,
    spec: '80286 · 12 MHz',
    medium: 'hard drive',
    icon: 'hdd',
    angle: 'Case',
    detail: '40 MB hard drive',
    action: 'Boot from HDD',
    desk: 'DTK Tech-1230 desktop with an RGB monitor and a 101-key keyboard',
    play: 'Enhanced color monitor connected to the DTK Tech-1230',
    deck: 'DTK front panel with keyboard lock, hard-drive lamp, Turbo and Reset switches',
    cuts: [
      [1.5, 'desk'],
      [3.2, 'play'],
    ],
    views: dtkViews,
  },
  ti: {
    name: 'TI-99/4A',
    title: 'Firefly',
    directional: true,
    short: 'TI',
    year: 1981,
    spec: 'Texas Instruments · 16-bit',
    medium: 'cartridge',
    icon: 'module',
    angle: 'Module',
    detail: 'Command Module',
    action: 'Insert cartridge',
    desk: 'Silver and black Texas Instruments TI-99/4A with a Sony Trinitron and Firefly cartridge',
    deck: 'The Firefly Command Module in the guide beside the TI keyboard',
    cuts: [
      [1.05, 'desk'],
      [2.15, 'play'],
    ],
    views: tiViews,
  },
  kaypro: {
    name: 'Kaypro 10',
    title: 'BASIC-80',
    short: 'Kaypro',
    year: 1983,
    spec: 'Z80A · CP/M 2.2',
    medium: 'hard drive',
    icon: 'hdd',
    angle: 'Panel',
    detail: '10 MB hard disk',
    action: 'Start BASIC',
    desk: 'Kaypro 10 portable computer and its detachable keyboard with coiled cable',
    deck: 'Front panel with power and hard disk ready lamps beside the empty floppy drive',
    play: 'Kaypro 10 green monochrome display',
    cuts: [[2.05, 'play']],
    views: kayproViews,
  },
  performa: {
    name: 'Macintosh Performa 400',
    title: 'System 7.0.1P',
    short: 'Mac',
    year: 1992,
    spec: 'Apple · 16 MHz 68030',
    medium: 'hard drive',
    icon: 'hdd',
    angle: 'Case',
    detail: '80 MB SCSI',
    action: 'Start Macintosh',
    desk: 'Apple Macintosh Performa 400 with a 14-inch display, Apple Keyboard II and mouse',
    deck: 'Front of the Performa 400 and the power switch on the monitor',
    play: 'Macintosh color display',
    cuts: [[1.3, 'play']],
    views: performaViews,
  },
  se: {
    name: 'Macintosh SE',
    title: 'The Long Tide',
    short: 'Mac SE',
    year: 1987,
    spec: 'Apple · 8 MHz 68000',
    medium: 'hard drive',
    icon: 'hdd',
    angle: 'Case',
    detail: '20 MB SCSI',
    action: 'Open story',
    desk: 'Apple Macintosh SE with the Apple Standard Keyboard and a one-button ADB mouse',
    deck: 'Macintosh SE disk activity light and 800K floppy drive',
    play: 'Macintosh SE nine-inch black-and-white display',
    cuts: [[1.1, 'play']],
    views: seViews,
  },
};
export function prepareViews(machine) {
  const keys = ['desk', 'deck', 'play'];
  if (machine === 'atari') keys.push('pressed');
  else if (rooms[machine].medium !== 'hard drive') keys.push('desk-loaded', 'deck-loaded');
  if (machine === 'amiga') keys.push('desk-boot', 'deck-boot');
  keys.push(...Object.keys(regions[machine] || {}));
  const prefix = machine === 'atari' ? '' : machine + '-';
  const views = {};
  for (const key of keys) {
    const pic = new Image();
    pic.src = asset(prefix + key + '.webp');
    views[key] = pic;
  }
  return views;
}

// These are 16 cropped Cycles frames per insertion. The idle camera image
// supplies the rest of the desk so only the moving region needs new pixels.
export function createTransport(container) {
  const panel = document.createElement('canvas');
  panel.className = 'insertion';
  panel.hidden = true;
  const ctx = panel.getContext('2d', { alpha: false });
  container.append(panel);
  let frame = -1,
    sheet;
  return (key, views, elapsed) => {
    const system = key === 'amiga' && elapsed < 5.6;
    const part = key === 'ti' ? 'module' : system ? 'system' : 'disk';
    const start = key === 'amiga' && !system ? 5.6 : 0;
    const tile = Math.round(((elapsed - start) * 17) / 0.9) - 1;
    const img = views?.[part];
    if (tile < 0 || tile >= 16 || !img?.naturalWidth) {
      panel.hidden = true;
      return;
    }
    panel.hidden = false;
    if (sheet !== img) {
      sheet = img;
      const [x, y, w, h] = regions[key][part];
      panel.style.left = x / 13.2 + '%';
      panel.style.top = y / 5.5 + '%';
      panel.style.width = w / 13.2 + '%';
      panel.style.height = h / 5.5 + '%';
      panel.width = img.naturalWidth / 4;
      panel.height = img.naturalHeight / 4;
      frame = -1;
    }
    if (frame === tile) return;
    frame = tile;
    const { width: w, height: h } = panel;
    ctx.drawImage(img, (tile % 4) * w, Math.floor(tile / 4) * h, w, h, 0, 0, w, h);
  };
}
