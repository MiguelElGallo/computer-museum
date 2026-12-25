# Rebuild the models

The web app already includes the finished views and GLB. Use these commands only to regenerate artwork or the animated source file. Each Blender run starts a new empty background process. The save and export commands overwrite the corresponding generated files in this checkout.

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
```

The wrapper points temporary storage, Blender user resources and cache directories at the external job directory. The builder checks Blender’s actual temporary path. It writes the renders and camera projections to `$JOB/renders`. The publish script encodes four WebP files and transfers the matching projections to `src/angles.json`. Run the full set after moving the camera or any device.

## Generate the timeline

Run `npm ci` and install the Playwright Chromium browser if missing. In a separate terminal at the repository root, run `npm run dev -- --port 5185 --strictPort`. The atlas generator uses that address by default. In the first terminal, with the same external `JOB` as above, run the following.

```sh
export TMPDIR="$JOB/temp" TMP="$JOB/temp" TEMP="$JOB/temp"
node blender/atlas.mjs
./blender/run.sh save
```

The atlas generator uses the actual game and tape decoder to draw 255 display frames plus one unused tile, then writes a PCM WAV. The save script packs both assets, converts lettering to geometry, keys the reel rotation and Play key, and adds camera cuts. The verification script reopens the file, checks the packed assets and key states, renders three sample frames, and compares a mixdown to the source WAV at its two-second offset.

The saved scene targets the external render directory. Choose a new output directory if you move the file to another machine. The browser viewer needs a separate `npm run build` after regenerating assets.
