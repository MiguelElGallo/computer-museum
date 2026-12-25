# Loading Coast 64 and Skywake from floppy disk

Choose **Load from disk** on the Commodore 64 or **Boot & load game** on the Amiga 500. The exhibit handles disk insertion, typing and launch. Watch the drive lights as you listen. The C64 uses a single external drive. The Amiga switches from its internal system drive to an external game drive.

## Coast 64 on the Commodore 64

The blue startup display follows the [Commodore 64 User’s Guide](https://www.commodore.ca/manuals/c64_users_guide/c64-users_guide-01-setup.pdf#page=8). The exhibit draws its own pixel alphabet. The 5¼-inch disk slides into the 1541-II and the lever closes. Listen for the key presses as the machine enters `LOAD"COAST 64",8,1`. Device 8 selects the drive and the final 1 requests the program's saved load address. The exhibit types `RUN` after the ready prompt returns. See the [1541 User’s Guide, section 6.3](https://datassette.s3.us-west-004.backblazeb2.com/manuais/1541_users_guide.pdf#page=115).

The drive spins up at 3.2 seconds. It seeks the directory on track 18 and then visits tracks 17, 22 and 12. The virtual disk reserves 683 sectors of 256 bytes across 35 tracks. See the [1541-II Service Manual](https://www.historybit.it/wp-content/uploads/2024/03/1541-II_Service_Manual.pdf#page=3) and [diskette layout in The Anatomy of the 1541 Disk Drive](https://www.bitsavers.org/pdf/commodore/The_Anatomy_of_the_1541_Disk_Drive_Jun84.pdf#page=114). The exhibit reaches the game after 8.4 seconds.

Press **Space** to start and hold it for a boost. Steer with **←** and **→** or press the corresponding side of the screen. Checkpoints come every 420 metres and add 11 seconds to the clock. Leaving the road slows the car.

### Graphics and engine sound

[Coast 64](../src/coast.js) targets 25 frames per second. It draws a 160 × 200 multicolor bitmap with double-width pixels and a [16-color approximation of VIC-II output](https://www.pagetable.com/c64ref/colors/). Each 4 × 8 cell shares black with the rest of the screen and can use three other colors. When a cell needs more, the renderer keeps the three most frequent and maps the rest to the nearest available color.

The game overlays up to eight 12 × 21 multicolor sprites. Four vertically expanded sections form the cyan coupe, two carry the rear lights and up to two show approaching vans. Black and white are shared across the sprites. Each gets one more color and transparency. See the [Commodore 64 Programmer’s Reference Guide on bitmaps](https://www.commodore.ca/wp-content/uploads/2018/11/c64-programmers_reference_guide-03-programming_graphics.pdf#page=24) and [sprites](https://www.commodore.ca/wp-content/uploads/2018/11/c64-programmers_reference_guide-03-programming_graphics.pdf#page=33).

Listen for the pitch change as the car shifts gears. Two filtered oscillators make the engine sound. A third handles the start, checkpoint and crash cues. This follows the [three-voice design of the SID sound chip](https://www.commodore.ca/wp-content/uploads/2018/11/c64-programmers_reference_guide-07-appendices.pdf#page=85).

## Skywake on the Amiga 500

The first 3½-inch disk supplies a Workbench 1.3-style desktop. Its boot illustration, lettering, icons and progress window are original pixel art. At 5.6 seconds the *Skywake* disk slides into the external drive. Both disks stay inserted. The internal drive is called `DF0:` and the first external drive is `DF1:`. The icons appear as the disks become available. See [Workbench Basic Operations](https://wiki.amigaos.net/wiki/AmigaOS_Manual%3A_Workbench_Basic_Operations).

Each virtual double-density disk holds 80 cylinders × 2 sides × 11 sectors × 512 bytes, or 880 KiB. See [About Amiga Floppy Disks](https://amigadev.elowar.com/read/ADCD_2.1/Devices_Manual_guide/node00DF.html). At 6.5 seconds the second spindle starts. The head seeks the catalog, then visits cylinders 4, 31 and 5 for the game data. *Skywake* appears at 10.8 seconds.

Hold **Space** or the screen to climb and release to descend. The ship fires automatically. You start with three shields. Survive eight waves and take down the final boss.

### Graphics and sampled sound

[Skywake](../src/skywake.js) targets 50 frames per second. Its 320 × 240 picture fits inside the [Amiga’s 320 × 256 PAL display](https://amigadev.elowar.com/read/ADCD_2.1/Hardware_Manual_guide/node0004.html). The game uses a fixed palette of 32 colors selected from 4,096 possible 12-bit values. The [scrolling landscape](../src/skyscape.js) uses 22 entries and the disk supplies the remaining ten for the action.

The [audio engine](../src/arcade-audio.js) follows the [Amiga’s four 8-bit sound channels](https://amigadev.elowar.com/read/ADCD_2.1/Hardware_Manual_guide/node00D7.html). Two play an original 16-second stereo loop generated with the Sound plugin and premixed at 10 kHz per channel. The other two play 12 kHz effects. Listen for the cannon on the left and impacts on the right, following the [stereo channel assignments](https://amigadev.elowar.com/read/ADCD_2.1/Hardware_Manual_guide/node00D9.html).

## Drive sounds and timing

Mechanical effects are synthesized at 48 kHz. A filtered noise burst follows the sliding disk. Short decaying resonances suggest the latch and keys. A motor model varies the speed of a 300 rpm spindle during acceleration and coast-down. Each head movement triggers a train of impacts. The 1541 uses two steps per track. The Amiga uses faster pulses spaced 3.7 ms apart with a startup delay of at least 500 ms. See [Commodore’s drive mechanism description](https://www.opweb.de/pdf/commodore--1541--service--ID9152.pdf#page=7), [Amiga disk subsystem timing](https://amigadev.elowar.com/read/ADCD_2.1/Hardware_Manual_guide/node018E.html) and [double-density spindle speed](https://amiga.net.au/files/Tech_Amiga/Commodore_A4000_Pilot_Production_Release_300.pdf#page=8).

The sound levels, resonances, seek paths and overall durations are illustrative. No physical drive was sampled or benchmarked. Muting the audio leaves the disk reads intact.

## What the simulation reads

| Virtual disk | What the loader reads |
| --- | --- |
| C64 game | 759 bytes for the car and van artwork, palette and 28 stretches of road |
| Amiga system | A desktop description with a title, colors and the path `DF1:Skywake` |
| Amiga game | 718 bytes for the ship and enemy artwork, ten colors and eight attack formations |

Each virtual disk has a small exhibit-specific catalog and three noncontiguous data sectors. Every occupied sector has a 16-bit weighted checksum. The [loader](../src/floppy.js) reads the file length and sector addresses from the catalog and checks each sector before returning the bytes. The browser supplies the game engines, effects bank and [Skywake soundtrack](../public/skywake.pcm) separately.

These are browser games with selected graphics and sound constraints. The frame rates are targets for the exhibit. The simulation does not measure CPU cycles, emulate chip registers or run native binaries, ROMs or Workbench. The sector arrays match the original media capacities and use a custom format incompatible with D64 and ADF disk images.

Run `node --test tests/floppy.test.js tests/coast.test.js tests/skywake.test.js` from the repository root to check damaged sectors, both loading sequences, motor timing, WAV export and gameplay.
