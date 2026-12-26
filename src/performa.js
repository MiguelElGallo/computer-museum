// The disk reads, startup screens, museum clock and downloadable sound all
// run on this one compressed timeline. The green LED indicates power.
const sampleRate = 48000;
const duration = 7;
const scan = 1.35;
const welcome = 2.64;
const finder = 6.35;
const extensions = [3.47, 3.92, 4.68, 5.14, 5.89];

function progress(t) {
  const state = (phase, label) => ({ phase, label, active: t >= 0, drive: 'HDD' });
  if (t >= duration) return state('done', 'Desktop ready');
  if (t >= finder) return state('finder', 'Opening Finder');
  if (t >= extensions[0]) return state('extensions', 'System extensions');
  if (t >= welcome) return state('system', 'System 7.0.1P');
  if (t >= scan) return state('disk', 'Reading SCSI disk');
  return state('start', 'Power on');
}

const cycle = (2 * Math.PI) / sampleRate;
const ramp = (t) => Math.min(1, Math.max(0, t));

// One struck chord. Each voice has a bright attack, a beating pair of
// fundamentals and a much softer tail. No ROM samples or recorded audio.
function chime(pcm) {
  const start = sampleRate * 0.13;
  for (const [hz, gain] of [
    [146.83, 0.073],
    [220, 0.068],
    [293.66, 0.081],
    [369.99, 0.063],
    [493.88, 0.029],
  ]) {
    for (let i = 0; i < sampleRate * 2.2; i++) {
      const t = i / sampleRate;
      const phase = cycle * i * hz;
      const envelope = ramp(t / 0.008) * Math.exp(-t * 2.24) * ramp((2.2 - t) / 0.2);
      const note = 0.67 * Math.sin(phase) + 0.33 * Math.sin(phase * 1.0043);
      const strike = 0.55 * Math.sin(phase * 2.002) + 0.24 * Math.sin(phase * 3.012);
      pcm[start + i] += gain * envelope * (note + strike * Math.exp(-t * 4.8));
    }
  }
}

function startup() {
  const pcm = new Float32Array(sampleRate * duration);
  let seed = 400;
  const noise = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x80000000 - 1;
  };

  let spindle = 0,
    air = 0;
  for (let i = 0; i < pcm.length; i++) {
    const t = i / sampleRate;
    const spin = 1 - (1 - ramp((t - 0.04) / (scan - 0.04))) ** 2;
    spindle += cycle * 60 * spin;
    air += 0.08 * (noise() - air);
    const motor =
      0.012 * Math.sin(2 * spindle) + 0.009 * Math.sin(7 * spindle) + 0.004 * Math.sin(17 * spindle);
    pcm[i] = ramp((duration - 0.05 - t) / 0.36) * (motor * spin + 0.04 * air * ramp(t / 0.48));
  }

  // A short plastic switch snap, then two impulses for each seek as the
  // arm accelerates and settles. Varying the travel gives each read a rhythm.
  function click(at, hz, gain) {
    const start = Math.round(at * sampleRate);
    for (let i = 0; i < sampleRate * 0.052; i++) {
      const ring = cycle * hz * i;
      const fall = Math.exp((-i / sampleRate) * 145);
      pcm[start + i] +=
        gain * fall * (0.67 * Math.sin(ring) + fall * (noise() + 0.48 * Math.sin(ring * 3.4)));
    }
  }

  function seek(at, count) {
    for (let n = 0; n < count; n++) {
      const gap = 0.013 + 0.006 * noise();
      click(at, 560 + 60 * noise(), 0.071);
      click(at + gap, 419 + 47 * noise(), 0.052);
      at += gap + 0.019 + 0.007 * noise();
    }
  }

  click(0.01, 690, 0.13);
  click(0.028, 322, 0.1);
  chime(pcm);
  seek(scan, 4);
  seek(1.86, 2);
  seek(2.34, 3);
  seek(welcome, 4);
  extensions.forEach((at, i) => seek(at - 0.1, i % 2 ? 2 : 3));
  seek(finder, 5);
  return pcm;
}

export function createPerforma() {
  return { pcm: startup(), sampleRate, duration, progress };
}

// Original, two-pixel grid artwork for the 640 × 480 display. The first
// startup screens are monochrome. Extensions introduce small bits of color.
const black = '#101013';
const white = '#fffffc';
const colors = {
  '#': black,
  o: white,
  '+': '#b7b7bc',
  '-': '#65656e',
  b: '#4698f0',
  y: '#ffe148',
  g: '#26b684',
};
const computer = [
  ' ################## ',
  '#oooooooooooooooooo#',
  '#oo##############o+#',
  '#o#--------------#+#',
  '#o#-oooooooooooo##+#',
  '#o#-ooo#oooo#ooo##+#',
  '#o#-ooo#oooo#ooo##+#',
  '#o#-oooooooooooo##+#',
  '#o#-oo#oooooo#oo##+#',
  '#o#-ooo######ooo##+#',
  '#o#-oooooooooooo##+#',
  '#oo##############o+#',
  '#ooooooooooooooooo+#',
  '#ooooooooooooooooo+#',
  '#ooooooooo########+#',
  '#oo##ooooooooooooo+#',
  '#oo##ooooooooooooo+#',
  '#o+++++++++++++++++#',
  ' ################## ',
  ' #+--------------+# ',
  ' ################## ',
];

const icons = [
  // Display, keyboard, sound, networking and printing
  [
    ' ############## ',
    '#ooooooooooooo+#',
    '#o############+#',
    '#o#bbbbbbbbbb#+#',
    '#o#bbbbbbbyyb#+#',
    '#o#bbbgbbbyyb#+#',
    '#o#bbgggbbbbb#+#',
    '#o#bgggggbbgb#+#',
    '#o#gggggggggg#+#',
    '#o############+#',
    '#ooooooooooogoo#',
    '#++++++++++++++#',
    ' ############## ',
    '     #++++#     ',
    '   ##++++++##   ',
    '   ##########   ',
  ],
  [
    '      #######   ',
    '     #       #  ',
    '     #       #  ',
    ' ############## ',
    '#ooooooooooooo+#',
    '#o############+#',
    '#ooooooooooooo+#',
    '#oo#######o###o#',
    '#ooooooooooooo+#',
    '#o########o###o#',
    '#ooooooooooooo+#',
    '#o#o#####oo###o#',
    '#o+++++++++++++#',
    ' ############## ',
  ],
  [
    '        ##      ',
    '       #o#   #  ',
    '      #oo#    # ',
    '     #oo+# #  # ',
    ' ####ooo+#  #  #',
    '#+++oooo+#  #  #',
    '#---oooo+#  #  #',
    '#---oooo+#  #  #',
    '#---+++++#  #  #',
    ' ####++++#  #  #',
    '     #+++# #  # ',
    '      #++#    # ',
    '       #+#   #  ',
    '        ##      ',
  ],
  [
    '    ########    ',
    '    #oooooo#    ',
    '    #obbbbo#    ',
    '    #obbbbo#    ',
    '    #++++++#    ',
    '    ########    ',
    '       ##       ',
    '   ##########   ',
    '   #        #   ',
    '#######  #######',
    '#ooooo#  #ooooo#',
    '#ogggo#  #oyyyo#',
    '#ogggo#  #oyyyo#',
    '#+++++#  #+++++#',
    '#######  #######',
  ],
  [
    '   ##########   ',
    '   #oooooooo#   ',
    '   #o####ooo#   ',
    '   #oooooooo#   ',
    '   #o######o#   ',
    ' ############## ',
    '#o############o#',
    '#oooooooooooooo#',
    '#o--oooooooogo+#',
    '#++++++++++++++#',
    '#+############+#',
    '#+#oooooooooo#+#',
    '###oo######oo###',
    '  #oooooooooo#  ',
    '  ############  ',
  ],
];

function icon(ctx, picture, x, y) {
  picture.forEach((row, i) => {
    for (let j = 0; j < row.length; j++) {
      const ink = colors[row[j]];
      if (ink) {
        ctx.fillStyle = ink;
        ctx.fillRect(x + 2 * j, y + 2 * i, 2, 2);
      }
    }
  });
}

// Variable-width bitmap lettering keeps this dialog independent of host fonts.
const alphabet = {
  W: [65, 65, 65, 73, 73, 85, 34],
  e: [0, 0, 14, 17, 31, 16, 15],
  l: [1, 1, 1, 1, 1, 1, 1],
  c: [0, 0, 7, 8, 8, 8, 7],
  o: [0, 0, 14, 17, 17, 17, 14],
  m: [0, 0, 118, 73, 73, 73, 73],
  t: [0, 4, 14, 4, 4, 4, 3],
  M: [65, 99, 85, 73, 65, 65, 65],
  a: [0, 0, 14, 1, 15, 17, 15],
  i: [1, 0, 1, 1, 1, 1, 1],
  n: [0, 0, 30, 17, 17, 17, 17],
  s: [0, 0, 15, 16, 14, 1, 30],
  h: [16, 16, 30, 17, 17, 17, 17],
  '.': [0, 0, 0, 0, 0, 0, 1],
};

function welcomeBox(ctx) {
  ctx.fillStyle = black;
  ctx.fillRect(162, 186, 320, 84);
  ctx.fillRect(160, 184, 320, 84);
  ctx.fillStyle = white;
  ctx.fillRect(161, 185, 318, 82);
  ctx.fillStyle = black;
  ctx.fillRect(164, 188, 312, 76);
  ctx.fillStyle = white;
  ctx.fillRect(166, 190, 308, 72);
  icon(ctx, computer, 184, 205);

  ctx.fillStyle = black;
  let x = 240;
  for (const letter of 'Welcome to Macintosh.') {
    if (letter === ' ') {
      x += 8;
      continue;
    }
    const glyph = alphabet[letter];
    const width = Math.max(...glyph).toString(2).length;
    glyph.forEach((bits, row) => {
      for (let col = 0; col < width; col++) {
        if (bits & (1 << (width - 1 - col))) ctx.fillRect(x + 2 * col, 219 + 2 * row, 2, 2);
      }
    });
    x += width * 2 + 2;
  }
}

export function drawPerforma(ctx, t) {
  ctx.fillStyle = t < 0 ? '#171a1d' : t < 0.53 ? '#101014' : '#aaaab0';
  ctx.fillRect(0, 0, 640, 480);
  if (t < scan) return;
  if (t < welcome) return icon(ctx, computer, 300, 203);
  welcomeBox(ctx);
  // Early System 7 identified loading extensions at the lower left.
  extensions.forEach((at, i) => {
    if (t >= at) icon(ctx, icons[i], 20 + i * 40, 428);
  });
}
