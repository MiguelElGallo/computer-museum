# Loading Star Run from floppy disk

A single click performs the disk, keyboard and launch steps. The Commodore 64 uses one external drive. The Amiga 500 keeps its system disk in the internal drive while it opens the game from a second disk. The sounds come from the physical actions in each sequence. The bytes come from virtual disk sectors.

## Commodore 64 and 1541-II

The blue startup display follows the [Commodore 64 User’s Guide](https://www.commodore.ca/manuals/c64_users_guide/c64-users_guide-01-setup.pdf#page=8). The exhibit draws its own pixel alphabet. The 5¼-inch disk slides into the external drive and the lever closes. Listen for the key presses as the machine enters `LOAD"STAR RUN",8,1`. Device 8 selects the drive and the final 1 requests the program's saved load address. The exhibit types `RUN` after the ready prompt returns. See the [1541 User’s Guide, section 6.3](https://datassette.s3.us-west-004.backblazeb2.com/manuais/1541_users_guide.pdf#page=115).

The drive spins up at 3.2 seconds. It seeks the directory on track 18 and then visits tracks 17, 22 and 12. The virtual disk reserves 683 sectors of 256 bytes across 35 tracks. See the [1541-II Service Manual](https://www.historybit.it/wp-content/uploads/2024/03/1541-II_Service_Manual.pdf#page=3) and [diskette layout in The Anatomy of the 1541 Disk Drive](https://www.bitsavers.org/pdf/commodore/The_Anatomy_of_the_1541_Disk_Drive_Jun84.pdf#page=114). The exhibit reaches the game after 8.4 seconds.

## Amiga 500 and two drives

The first 3½-inch disk supplies a Workbench 1.3-style desktop. Its boot illustration, lettering, icons and progress window are original pixel art. At 5.6 seconds, Star Run slides into the external drive. Both disks stay inserted. The internal drive is called `DF0:` and the first external drive is `DF1:`. The icons appear as the disks become available. See [Workbench Basic Operations](https://wiki.amigaos.net/wiki/AmigaOS_Manual%3A_Workbench_Basic_Operations).

Each virtual double-density disk holds 80 cylinders × 2 sides × 11 sectors × 512 bytes, or 880 KiB. See [About Amiga Floppy Disks](https://amigadev.elowar.com/read/ADCD_2.1/Devices_Manual_guide/node00DF.html). At 6.5 seconds the second spindle starts. The head seeks the catalog, then visits cylinders 4, 31 and 5 for the game data. Star Run appears at 10.8 seconds.

## Sound and timing

Mechanical effects are synthesized at 48 kHz. A filtered noise burst follows the sliding disk. Short decaying resonances suggest the latch and keys. A motor model varies the speed of a 300 rpm spindle during acceleration and coast-down. Each head movement triggers a train of impacts. The 1541 uses two steps per track. The Amiga uses faster pulses spaced 3.7 ms apart with a startup delay of at least 500 ms. See [Commodore’s drive mechanism description](https://www.opweb.de/pdf/commodore--1541--service--ID9152.pdf#page=7), [Amiga disk subsystem timing](https://amigadev.elowar.com/read/ADCD_2.1/Hardware_Manual_guide/node018E.html) and [double-density spindle speed](https://amiga.net.au/files/Tech_Amiga/Commodore_A4000_Pilot_Production_Release_300.pdf#page=8).

The sound levels, resonances, seek paths and overall durations are illustrative. No physical drive was sampled or benchmarked. Muting the audio leaves the disk reads intact.

## What the simulation reads

The browser supplies the game engine. The virtual disks use a small exhibit-specific catalog and three noncontiguous data sectors. The Star Run file holds 240 bytes for the ship, palette and course. The Amiga system disk stores a desktop descriptor with a title, colors and the game path. Every occupied sector has a 16-bit weighted checksum. The loader reads the file length and sector addresses from the catalog and checks each sector before returning the bytes.

The exhibit does not execute Commodore ROMs, an Amiga operating system or native game binaries. The sector arrays use the sizes of the original media but do not implement D64 or ADF filesystems.

Run `node --test tests/floppy.test.js` from the repository root. The tests include damaged sectors, both drive sequences, screen rendering calls, motor timing and WAV export.
