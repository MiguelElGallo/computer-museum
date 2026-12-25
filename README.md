# Computer Museum

**[Play the exhibit on GitHub Pages](https://miguelelgallo.github.io/computer-museum/)**

A playable exhibit featuring the Atari 65XE, a 14-inch Sony Trinitron and a portable program recorder. The recorder takes the same compact cassette you could use for a mixtape.

![The 65XE, recorder and Sony television on the museum desk](docs/desk.webp)

Select **Load from tape** once. Listen for the prompt, the latch on the recorder and three bursts of data. After 9.7 seconds, *Star Run* appears on the television.

Hold **Space**, **↑** or the screen to fly up. Release to descend. Fly through the gaps between the towers. Press again after a crash to retry. **Reset Atari** returns to the desk.

## Open the exhibit

The portable build is a single HTML file with the models, images, typefaces, game and sound generator embedded. Open `dist/Computer Museum.html` in a browser after building. You can copy that file to another computer. The separate `dist/Star Run.wav` is the sound of one complete load.

To build from a fresh checkout, use Node 22.12+ or a recent Node 24 or 26 release.

```sh
npm ci
npm run build
```

For development, run `npm run dev` and open the local address it prints. The ordinary site in `dist/index.html` uses HTTP and fetches the 3D model on demand. No account, audio recording, external service or Atari ROM is required.

| View | What to try |
| --- | --- |
| Desk | Start the load or click the glass to move closer. |
| Cassette | Press Play on the recorder. Watch the two hubs turn at different speeds. |
| Screen | Play *Star Run*. Keyboard and pointer controls work in the desk view too. |
| 3D view | Drag to rotate, scroll or pinch to zoom, and right-drag to pan. Requires WebGL 2. |

**Exhibit notes** contains an option for the original 20-second leader and a WAV download. This extends the total wait to 28.45 seconds. Both modes transmit the records at 600 baud. Mute silences the speaker without changing the decoding process.

## How the exhibit works

- The default camera views use Blender Cycles renders. Blender exports the coordinates of the curved tube, reels and Play key so that the live display and the transport line up with the hardware. The separate Three.js viewer loads the same geometry from [exhibit.glb](public/exhibit.glb).
- The recorder synthesizes a mono listening mix with a prompt, mechanical sounds, motor, TV speaker and cassette tones. The browser decodes the waveform and verifies every record before passing the bytes to the game. The [signal notes](docs/tape.md) describe the two audio paths, record layout, shortened leader and tests.
- *Star Run* is an original game. Its 240-byte payload supplies the ship artwork, palette and obstacle course. JavaScript supplies the runtime. The exhibit does not emulate a complete Atari or boot arbitrary software.
- The [editable Blender scene](blender/Exhibit%2001.blend) includes its own 17-second demonstration. In Blender, use camera view and Material Preview or Rendered shading, then play the timeline from frame 1. Camera markers cut from desk to recorder, back to desk and finally to the game. The screen frames and sound are packed into the file. The interactive game lives in the browser.

## Hardware references

The model is an independent visual reconstruction. The [65XE collection entry](https://computersmuseum.com/collection/atari/atari-65-xe/), [keyboard photos](https://www.rigpix.com/vcomp/atari_65xe.htm) and [side views](https://retroordenadoresorty.blogspot.com/2019/09/atari-65xe-1985.html) informed the case, key rows and vents. The footprint is 350 × 235 mm. Case height, key profiles and ports are visual estimates.

The television takes its proportions from [Sony’s 14-inch Trinitron family](https://markfixesstuff.com/wp-content/uploads/2026/10/KV14M1-OM-SONY-EN.pdf#page=2). Its period-style front panel combines a side speaker and lower controls. The portable recorder takes cues from [Atari program recorders](https://www.atarimania.com/machines/atari-400-800-xl-xe/faq/24) and has a wide lid to expose the tape and hubs. These two models do not claim a particular production SKU. The 1985 date identifies the computer. All device marks belong to their respective owners.

Three.js and bundled font licenses are in [third-party.txt](public/third-party.txt).

## Verification

```sh
npm test
npm run build
npx playwright install chromium
npm run smoke
```

The smoke test opens the portable build with desktop and touch controls. It checks full and short timing, cancellation, WAV download, the Web Audio buffer, 3D controls, loading, flight, retry and reset. Set `MUSEUM_URL` to test an HTTP version on both passes. Set `MUSEUM_SHOTS` to an external directory to capture screenshots. Use `npm run format` for the web sources.

## GitHub Pages

The [Pages workflow](.github/workflows/pages.yml) runs the unit tests and builds the site on pull requests. Pushes to `main` also deploy `dist/`. The site uses relative asset URLs so the same build works under the project path or at a domain root.

```sh
MUSEUM_URL=https://miguelelgallo.github.io/computer-museum/ npm run smoke
```

See [Rebuild the models](docs/blender.md) for asset generation. Blender is optional for the browser build.
