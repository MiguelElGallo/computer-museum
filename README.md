# Computer Museum

**[Choose a room on GitHub Pages](https://miguelelgallo.github.io/computer-museum/)**

Load a cassette on an Atari 65XE, race on a Commodore 64, fly on an Amiga 500, boot a DTK Tech-1230 from its hard drive, slide a cartridge into a TI-99/4A, write BASIC on a Kaypro 10, paint on a Macintosh Performa 400 or play a text adventure on a Macintosh SE. You can inspect each computer in 3D. The Atari, Commodore and TI rooms use a 14-inch Sony Trinitron. The DTK uses an RGB monitor. The Kaypro has a built-in green screen. The Performa drives a separate 14-inch color monitor. The SE has a built-in 9-inch monochrome display.

![Eight computer rooms including the Macintosh SE](docs/rooms.webp)

| Room | Software | One click starts the sequence | Load time | Blender source |
| --- | --- | --- | --- | --- |
| [01 · Atari 65XE](https://miguelelgallo.github.io/computer-museum/#atari) | Star Run | **Load from tape** plays a compact cassette, the kind used for a mixtape. Listen for the prompt, the latch and three bursts of data. | 9.7 s | [Exhibit 01](blender/Exhibit%2001.blend) |
| [02 · Commodore 64](https://miguelelgallo.github.io/computer-museum/#c64) | Coast 64 | **Load from disk** inserts a 5¼-inch floppy into a 1541-II, locks the lever and types the load command. | 8.4 s | [Exhibit 02](blender/Exhibit%2002.blend) |
| [03 · Amiga 500](https://miguelelgallo.github.io/computer-museum/#amiga) | Skywake | **Boot & load game** starts a simulated Workbench desktop from the internal 3½-inch drive (DF0). The external drive (DF1) reads the game from a second disk. | 10.8 s | [Exhibit 03](blender/Exhibit%2003.blend) |
| [04 · DTK Tech-1230](https://miguelelgallo.github.io/computer-museum/#dtk) | Volt | **Boot from HDD** starts a simulated memory test and DOS, then runs the installed game from drive C. | 7.8 s | [Exhibit 04](blender/Exhibit%2004.blend) |
| [05 · TI-99/4A](https://miguelelgallo.github.io/computer-museum/#ti) | Firefly | **Insert cartridge** slides the Command Module into its slot and selects Firefly from the TI program menu. | 5.4 s | [Exhibit 05](blender/Exhibit%2005.blend) |
| [06 · Kaypro 10](https://miguelelgallo.github.io/computer-museum/#kaypro) | BASIC-80 | **Start BASIC** boots from the 10 MB hard disk, selects CP/M user area 7 and starts MBASIC. | 6 s | [Exhibit 06](blender/Exhibit%2006.blend) |
| [07 · Macintosh Performa 400](https://miguelelgallo.github.io/computer-museum/#performa) | System 7.0.1P | **Start Macintosh** starts the display, plays the startup chord and opens Launcher and Paint from the 80 MB SCSI hard disk. | 7 s | [Exhibit 07](blender/Exhibit%2007.blend) |
| [08 · Macintosh SE](https://miguelelgallo.github.io/computer-museum/#se) | The Long Tide | **Open story** starts the compact Mac from its 20 MB SCSI disk and launches an original text adventure. | 6.5 s | [Exhibit 08](blender/Exhibit%2008.blend) |

## Playing The Long Tide on the Macintosh SE

You keep the lighthouse. At dawn the ferry goes for scrap, and the child drawing on the pier is calling you from thirty years in the future. Can you find another use for the boat?

Choose **Open story**. Type `TUNE` and press **Return**, or tap one of the three commands under the screen. The radio moves you between 1987, 2017 and 2047. Walk `EAST` or `WEST` and try `LISTEN` when you meet someone. `EXAMINE RADIO`, `NOTES` and `HINT` can help. Both endings are reachable by touch alone. Use `RESTART` to try the other ending. Changing cameras keeps your place. Resetting or leaving the room starts a fresh story.

## Using the Macintosh Performa 400

In **Screen**, pick a color and drag across the lake to paint. Use **Undo** to take back a stroke or **File → Restore Picture** to bring back the original. **Launcher** opens the calculator, computer information and hard disk with one click or tap. Try `6 * 7` and **Enter** on a keyboard, or tap the calculator buttons.

Drag a striped title bar to move a window. Click the square on the left to close it. If you close Launcher, open **Macintosh HD** to find it again. Your drawing survives app and camera changes. Resetting the Mac or leaving the room clears it.

## Programming the Kaypro 10

At `Ok`, type `PRINT 6*7` and press **Return** to see `42`. On a touchscreen, tap the green screen or the command field to open the keyboard. Use **↑** to recall a command. You can switch between views while you work. Resetting the Kaypro or leaving the room clears the program.

Try a [short program with a loop and keyboard input](docs/mbasic.md) and see which BASIC-80 commands the exhibit supports.

## How to play

- **Star Run** — Hold **Space**, **↑** or the screen to climb. Release to descend. Fly through the gaps between the towers.
- **Coast 64** — Press **Space** to start and hold it to boost. Steer with **←** and **→**. On a touchscreen, tap or hold either side to steer. Hold the center to boost straight ahead. Dodge traffic and reach each checkpoint before time runs out.
- **Skywake** — Hold **Space**, **↑** or the screen to climb. Release to descend. Your ship fires automatically. You have three shields to survive eight waves and a final boss.
- **Volt** — Tap or press **Space** to launch the ball. Move the paddle with **←** and **→** or hold either side of the screen. Each gold fuse clears an entire row. Break all five before you lose three balls.
- **Firefly** — Tap or press **Space** to start. Your firefly jumps automatically. Use **←** and **→** or hold either side of the screen to land on the next pink flower. Avoid red spiders and reach the moon in each of three gardens.

Press again to retry. Opening the storage view, 3D view or exhibit notes pauses gameplay. Reset the computer to repeat the load, or choose **All rooms** to switch machines.

## Open the exhibit

The portable build is a single HTML file with the models, images, typefaces, five arcade games, the text adventure, BASIC interpreter, Mac desktop and audio embedded. Open `dist/Computer Museum.html` in a browser after building. You can copy that file to another computer. The separate `dist/Star Run.wav` is the sound of one complete Atari load.

To build from a fresh checkout, use Node 22.12+ or a recent Node 24 or 26 release.

```sh
npm ci
npm run build
```

For development, run `npm run dev` and open the local address it prints. The ordinary site in `dist/index.html` uses HTTP and fetches the 3D model on demand. No account, audio recording, external service or vintage ROM is required.

| View | What to try |
| --- | --- |
| Desk | Start the load or click the glass to move closer. |
| Cassette | Press Play on the recorder. Watch the two hubs turn at different speeds. |
| Drive / Drives | Watch the disks slide in. On the Amiga, follow the activity light from the keyboard to the external drive. |
| Case | On the DTK, click the red Reset button to boot. Watch for the hard drive light next to the green Turbo button. On the Performa, tap the monitor’s power switch to start both devices. On the SE, watch the lamp above the floppy drive during startup. |
| Module | Tap the Firefly label to insert the TI cartridge. Listen for the click and two beeps. |
| Panel | Look at the Kaypro’s power and drive-ready lights. The floppy drive stays empty. |
| Screen | Read and play The Long Tide, use the Performa desktop, enter BASIC commands on the Kaypro or play a game. Game controls work in the desk view too. |
| 3D view | Drag to rotate, scroll or pinch to zoom, and right-drag to pan. Requires WebGL 2. |

Open **Exhibit notes** to download the loading sounds for each machine as a WAV file. Tap **Test sound** to play two short tones through the same speaker connection the exhibit uses. The Kaypro and Mac go quiet after startup. The Atari, C64, DTK and TI title screens wait quietly for you to start playing. If audio is interrupted, return to the tab and tap **Tap to resume sound**. On iPad, check media volume, Silent Mode and the selected audio output in Control Center.

The museum requests [media playback](https://developer.mozilla.org/en-US/docs/Web/API/AudioSession/type) in supporting browsers. This can pause another app’s music. Muting the museum or leaving a room releases this request.

In the Atari room you can select the original 20-second leader to extend the total wait to 28.45 seconds. Both tape modes transmit the records at 600 baud. Mute silences the speaker without changing the decoding process.

## How the exhibit works

- The default camera views use Blender Cycles renders. Blender exports the coordinates of the curved tube, reels and Play key so that the live display and the transport line up with the hardware. The separate Three.js viewer loads the same geometry from the [Atari](public/exhibit.glb), [C64](public/c64.glb), [Amiga](public/amiga.glb), [DTK](public/dtk.glb), [TI](public/ti.glb), [Kaypro](public/kaypro.glb), [Performa](public/performa.glb) or [SE](public/se.glb) model.
- The Atari recorder synthesizes the prompt, keys, motor, TV speaker and cassette tones. The browser decodes the waveform and verifies every record. The 240 bytes supply the ship, palette and course for *Star Run*. The [signal notes](docs/tape.md) describe the two audio paths, record layout, shortened leader and tests.
- The Commodore machines read game data from virtual floppy disks and verify each sector. Compare the chunky road markings and engine tone in *Coast 64* with the scrolling landscape and sampled stereo sound in *Skywake*. The [disk notes](docs/floppy.md) explain the two loading sequences and the graphics and sound limits each game follows.
- The DTK loads *Volt* from three checked hard disk sectors. The [hard drive notes](docs/hdd.md) describe the simulated startup, 16-color EGA graphics and single PC speaker.
- The TI reads the garden maps and font from a simulated cartridge. The [Command Module notes](docs/cartridge.md) explain the two beeps, menu and how *Firefly* uses the TI video and sound chips.
- The Performa uses a [synthesized startup](src/performa.js) and an [interactive desktop](src/mac-desktop.js) drawn at 640 × 480. The 180 × 110 painting uses an indexed palette. The display doubles each brush pixel in both directions. The desktop, apps, icons, startup sound and lake illustration are original simulations.
- The SE uses a [simulated System 6 startup](src/se-boot.js) with a synthesized power-on tone and hard disk seeks. The Finder launches [The Long Tide](src/long-tide.js). The [512 × 342 black-and-white screen](src/se-screen.js) shows a different tide in each year. The story is silent after the disk stops.
- JavaScript runs the Mac desktop, the text adventure, five arcade games and a subset of BASIC-80. The startup screens and loading times are illustrative. The exhibit uses selected hardware constraints without emulating the original CPUs or operating systems. It cannot boot arbitrary programs.
- Each editable Blender scene includes its own 17-second demonstration. In Blender, use camera view and Material Preview or Rendered shading, then play the timeline from frame 1. Camera markers cut between the desk, storage device and screen. The screen frames and sound are packed into the file. The games, text adventure, BASIC prompt and desktop are interactive in the browser.

## Hardware references

These models are independent visual reconstructions. The [65XE collection entry](https://computersmuseum.com/collection/atari/atari-65-xe/), [keyboard photos](https://www.rigpix.com/vcomp/atari_65xe.htm) and [side views](https://retroordenadoresorty.blogspot.com/2019/09/atari-65xe-1985.html) informed the case, key rows and vents. The footprint is 350 × 235 mm. Case height, key profiles and ports are visual estimates.

The television takes its proportions from [Sony’s 14-inch Trinitron family](https://markfixesstuff.com/wp-content/uploads/2026/10/KV14M1-OM-SONY-EN.pdf#page=2). Its period-style front panel combines a side speaker and lower controls. The portable recorder takes cues from [Atari program recorders](https://www.atarimania.com/machines/atari-400-800-xl-xe/faq/24) and has a wide lid to expose the tape and hubs. These two models do not claim a particular production SKU. The 1985 date identifies the computer. All device marks belong to their respective owners.

The [Commodore 64 User’s Guide](https://www.homecomputermuseum.nl/wp-content/uploads/2020/04/Commodore-64_Users-Guide-1982.pdf#page=23) and [1541-II manual](https://mocagh.org/cbm/c1541II-manual.pdf#page=7) informed the second room. The third draws on the [Amiga 500 collection entry](https://www.esocop.org/model.php?id=4) and [system photographs](https://commons.wikimedia.org/wiki/File:Amiga500_system.jpg). The external 3½-inch drive is a period-style reconstruction.

The [DTK product catalog](https://thecomputerarchive.com/archivemain/Computer%20Components%20and%20Accessories/Catalogs/DTK%20Systems%20Motherboards%20Cards%20%281991%29.pdf) lists the Tech-1230 with an 80286 and 8/12 MHz operation. The [DTK case photographs](https://ancientelectronics.wordpress.com/2022/05/30/dtk-tech-1230/) informed its faceplate, power switch and keyboard lock. Its monitor, keyboard and 40 MB hard disk are representative choices for the exhibit.

The [Science Museum Group collection](https://collection.sciencemuseumgroup.org.uk/objects/co410431/texas-instruments-ti-99-4a-personal-computer) supplied the TI case and module dimensions. [Teardown photos](https://www.oldcomputr.com/texas-instruments-ti-994a-1981/) helped locate the keyboard, module guides and connectors. The cartridge label and game are original to this exhibit.

The Kaypro’s proportions follow the [1983 product specifications](https://retrocmp.de/kaypro/cc_1983-12_kaypro-10.pdf#page=1). [Front panel and keyboard photos](https://www.ripleyauctions.com/auction-lot/vintage-kaypro-10-full-featured-transportable-co_ADC4F78873) and [side views](https://q7.neurotica.com/Oldtech/Kaypro/Kaypro10.html) informed the model. The keyboard angle and cable position are estimates. The startup follows the [Kaypro 10 User Guide, page 51](https://retronik.silicium.org/DOCUMENTS/Info/Kaypro/NLS%20Kaypro%2010%20User%20Guide%20%28NLS%201983.05%29.pdf#page=58).

The 1992 Macintosh uses [Apple’s Performa 400 specifications](https://support.apple.com/en-us/112040) and the [Performa Display specification](https://savagetaylor.com/TIL/TIL10988.pdf). [Apple’s launch guide](https://www.savagetaylor.com/wp-content/uploads/documents/Apple_Directions/Apple_Direct_1992/Apple_Direct_09-92.pdf#page=25) describes the System 7.0.1P and Launcher bundle. The [case pictures](https://www.vectronicscollections.org/apple/macintoshperforma400.php), [Apple Keyboard II dimensions](https://www.savagetaylor.com/TIL/TIL09446.pdf) and [keyboard photos](https://applerescueofdenver.com/products-page/macintosh-to-powerpc/keyboards-mice-joysticks-macintosh/apple-keyboard-ii-m0487/) informed this model. The bezel profile, control placement and cable routing are estimates.

The compact Mac follows [Apple’s SE specifications](https://support.apple.com/en-us/112185), including the 512 × 342 resolution in the display notes. It uses the [single 800K diskette and 20 MB hard drive configuration](https://lowendmac.com/1987/mac-se/) and a US [M0116 Apple Standard Keyboard](https://commons.wikimedia.org/wiki/File:Apple_(Standard)_Keyboard_M0116.jpg). The handle, rear connectors and cable paths are approximations.

Three.js and bundled font licenses are in [third-party.txt](public/third-party.txt).

## Verification

```sh
npm test
npm run build
npx playwright install chromium
npm run smoke
```

The smoke test opens the portable build with desktop and touch controls. It checks full and short timing, cancellation, WAV download, the Web Audio buffer, 3D controls, loading, gameplay, retry, BASIC input, painting, calculator input, both story endings and reset. Set `MUSEUM_ALL_3D=1` to exercise WebGL in all eight rooms. Set `MUSEUM_URL` to test an HTTP version on both passes. Set `MUSEUM_SHOTS` to an external directory to capture screenshots. Use `npm run format` for the web sources.

To check the final audio signal in an iPad-sized touch browser, serve the site with `npm run dev` and use the local URL it prints. Run the following in a second terminal.

```sh
npx playwright install webkit
MUSEUM_INTERRUPT=1 node tests/ipad-audio.mjs
```

Set `MUSEUM_URL` to change the target or `MUSEUM_BROWSER=chromium` to use Chromium. These tests measure sound after the volume control, including recovery after a forced suspension. Only a physical iPad can confirm how iPadOS routes that sound to speakers or headphones.

## GitHub Pages

The [Pages workflow](.github/workflows/pages.yml) runs the unit tests and builds the site on pull requests. Pushes to `main` also deploy `dist/`. The site uses relative asset URLs so the same build works under the project path or at a domain root.

```sh
MUSEUM_URL=https://miguelelgallo.github.io/computer-museum/ npm run smoke
```

See [Rebuild the models](docs/blender.md) for asset generation. Blender is optional for the browser build.
