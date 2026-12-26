# Rebuild the models

The web app already includes the finished views and GLB models. Use these commands only to regenerate artwork or the animated source file. Each Blender run starts a new empty background process. The save and export commands overwrite the corresponding generated files in this checkout.

Tested on macOS with Blender 5.3.1, the system supplemental fonts, Node 26, Playwright Chromium and `cwebp`. The geometry is in metres with +Z up and the front panel facing −Y. When Blender exports to glTF it converts to +Y up.

## Generate the web assets

From the repository root, confirm the external volume is mounted before creating any directories. The scripts default to `/Volumes/ex1/tmp/computer-museum`. To use another external volume set `JOB` to a mounted directory on it.

```sh
df -h /Volumes/ex1
export JOB=/Volumes/ex1/tmp/computer-museum
./blender/run.sh glb
./blender/run.sh final desk deck play
./blender/run.sh final deck pressed
./blender/publish.sh
for machine in c64 amiga dtk ti kaypro performa se; do
  ./blender/run.sh "$machine" glb
  ./blender/run.sh "$machine" final desk deck play
  case "$machine" in
    c64|amiga|ti) ./blender/run.sh "$machine" motion ;;
  esac
done
```

The wrapper points temporary storage, Blender user resources and cache directories at the external job directory. The builder checks Blender’s actual temporary path. It writes the renders and camera projections to `$JOB/renders`. The publish script encodes four WebP files and transfers the matching projections to `src/angles.json`. The Commodore, DTK, TI, Kaypro and Macintosh builders publish the WebP files and projections directly. The `motion` pass renders 16 intermediate positions for each insertion. It packs the cropped images into a WebP sheet for the browser to synchronize with the loading audio. Update `src/motion.json` if you move a disk or cartridge outside its crop on the 1320 × 550 reference grid. Run the full set after moving the camera or any device.

## Generate the timeline

Run `npm ci` and install the Playwright Chromium browser if missing. In a separate terminal at the repository root, run `npm run dev -- --port 5185 --strictPort`. The atlas generator uses that address by default. In the first terminal, with the same external `JOB` as above, run the following.

```sh
export TMPDIR="$JOB/temp" TMP="$JOB/temp" TEMP="$JOB/temp"
node blender/atlas.mjs
./blender/run.sh save
./blender/run.sh atari portrait
for machine in c64 amiga dtk ti kaypro performa se; do
  node blender/atlas.mjs "$machine"
  ./blender/run.sh "$machine" animation
  ./blender/run.sh "$machine" portrait
done
```

The atlas generator uses the browser display code to draw 255 display frames plus one unused tile, then writes a PCM WAV. The save script packs both assets, converts lettering to geometry, animates the cassette, floppy or cartridge mechanism, and adds camera cuts. The verification script reopens the file, checks the packed assets and key states, renders three Atari sample frames, and compares a mixdown to the source WAV at its two-second offset. The portrait pass renders the gallery view with the title, BASIC prompt or Mac desktop on the CRT. The DTK timeline uses the hard drive access times in `activity.json` to animate the HDD lamp, with the PC speaker effects synchronized to a recorded paddle sequence. The Commodore, DTK and TI demonstrations mix down the same Web Audio voices used by the browser for the final seconds of play. The TI timeline shows a module travelling 87 mm, the program menu and a recorded series of jumps in *Firefly*. The interactive version keeps stereo output on the Amiga.

The Kaypro timeline follows its six-second hard drive startup, including the two red lamps, disk and keyboard sounds, and the automatic `USER 7` and `MBASIC` commands. It ends with a blinking cursor on the green CRT. The detachable keyboard is in `blender/kay_keys.py` and the case, panel and cable are in `blender/kaypro.py`.

The Performa timeline shows power-on at frame 31, the System 7 startup screen and the desktop at frame 136. The cursor moves from Paint to Launcher, opens Calculator and clicks 6 × 7 =. The atlas generator checks the result before packing the display frames. The original synthesized chord and drive sounds occupy the first seven seconds after power-on. Rebuild the atlas after changing the [desktop](../src/mac-desktop.js) or [boot sequence](../src/performa.js). The case and display are in `blender/performa.py`. The keyboard and mouse are in `blender/mac_keys.py`.

The Macintosh SE timeline cuts to the front of the case at frame 27 and the built-in CRT at frame 48. The disk activity lamp follows the read bursts in the [startup sound](../src/se-boot.js). The Long Tide opens at frame 129. The demonstration uses the [story parser](../src/long-tide.js) to enter `TUNE`, `EAST` and `LISTEN`. Rebuild the atlas after changing the story, [one-bit display](../src/se-screen.js) or boot sequence. The case and wiring are in `blender/se.py`, the Standard Keyboard is in `blender/se_keys.py` and the mouse is shared with the Performa.

The saved scene targets the external render directory. Choose a new output directory if you move the file to another machine. The browser viewer needs a separate `npm run build` after regenerating assets.
