# Room 04 · DTK Tech-1230

Select **Boot from HDD** or press the red Reset button in **Case** view. The game is installed on drive C. The empty slot on the front panel stays empty throughout startup.

## What to watch and listen for

| Time | Picture and sound |
| --- | --- |
| 0–1.5 s | The switch clicks. A fan and spindle accelerate. Short bursts of head movement coincide with the red HDD lamp. |
| 1.5–3.2 s | The memory count reaches 1,024 KB. The PC speaker gives one short beep at 2.6 seconds. |
| 3.2–5.95 s | The screen shows DOS starting from C. The command `C:\GAMES>VOLT` appears a letter at a time with the keystrokes. |
| 5.95–7.8 s | Three reads supply the game data. The mechanical sounds fade and the title screen appears. |

The browser and Blender share the same 48 kHz mono startup sound. To hear the sound separately, choose **Exhibit notes → Save loading sound**. In the browser, a single square-wave voice supplies short effects while playing. Each new cue replaces the previous one.

## What is simulated

[DTK’s catalog](https://thecomputerarchive.com/archivemain/Computer%20Components%20and%20Accessories/Catalogs/DTK%20Systems%20Motherboards%20Cards%20%281991%29.pdf) and a [photographed 286 system](https://ancientelectronics.wordpress.com/2022/05/30/dtk-tech-1230/) informed the reconstruction. This example runs at 12 MHz with a US-layout 101-key keyboard, a color monitor and 1 MB of RAM. The dimensions are visual estimates. The 40 MB disk is an example of a drive you could fit to this computer. The [ST-251 manual](https://www.bitsavers.org/pdf/seagate/mfm/ST-251/36016-001A_ST251_OEM_Manual_198511.pdf#page=8) informed the 3,600 rpm spindle sound and the [Seagate installation handbook](https://retrocmp.de/hdd/seagate/Seagate_Universal_Installation_Handbook_OCR.pdf#page=3) informed the layout.

[The hard drive simulation](../src/hdd.js) uses a small map of 512-byte sectors. A directory entry points to three sectors on separate cylinders. Each sector has an independent checksum. At the end of startup, the browser checks and assembles the 311 bytes that describe the level and the lettering in [Volt](../src/volt.js). Muting the audio leaves those bytes intact. The BIOS and DOS screens are illustrations. The room uses a shortened timeline, a custom directory format and JavaScript for the game.

## Playing Volt

Each of the five rows has one yellow lightning bolt. Hit it to discharge the row. The paddle edges change the return angle. The game draws 320 × 200 pixels using the sixteen standard EGA colors before the CRT effect is applied. [Game tests](../tests/volt.test.js) check the pixel palette and play through a win using only directional inputs. [Drive tests](../tests/hdd.test.js) cover damaged sectors, the activity lamp, the startup signal and the screen sequence.
