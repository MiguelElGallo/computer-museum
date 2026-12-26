# Room 05 · Texas Instruments TI-99/4A

Select **Insert cartridge** and watch **Firefly** slide into the slot to the right of the keyboard. The room handles both key presses. Take over when the game title appears.

## What to watch and listen for

| Time | Picture and sound |
| --- | --- |
| 0–0.9 s | The module slides along the guides and clicks into the connector. The screen goes dark as the console resets. |
| 0.9–3.04 s | A short beep sounds at 1.06 seconds. The TI title screen returns with two rows of color bars. |
| 3.04–4.84 s | The first key press sounds a second beep and opens the program menu. **1** selects TI BASIC and **2** selects Firefly. |
| 4.84–5.4 s | A second key press selects **2**. The row lights up, the screen clears and Firefly starts. |

## What is simulated

The [1981 TI-99/4A](https://americanhistory.si.edu/collections/object/nmah_1064832) had a 16-bit processor. The [Blender model](../blender/ti.py) depicts the early silver and black case with its [48-key keyboard](https://www.worldradiohistory.com/UK/Personal-Computer-World/80s/PCW-1983-07-S-OCR.pdf#page=31). The [Science Museum Group collection](https://collection.sciencemuseumgroup.org.uk/objects/co410431/texas-instruments-ti-99-4a-personal-computer) gives the dimensions we used for the console (377 × 256 × 70 mm) and command module (106 × 70 × 22 mm).

On the console, pressing a key at the title screen brought up a list of programs. A [module entry in GROM](https://www.unige.ch/medecine/nouspikel/ti99/headers.htm) appeared after the built-in TI BASIC entry. The museum redraws these screens and highlights the automatic choice. The 5.4 seconds include time to read the menu. The console could read the module directly.

The [cartridge simulation](../src/cartridge.js) uses a 36-byte GROM record to name the program and locate its data in an 8 KiB ROM. The browser checks both arrays and reads 244 bytes for the game header, three pond layouts and lettering. JavaScript runs the game. The module contains no TI firmware or executable game code.

The [TMS9919 sound chip](https://www.unige.ch/medecine/nouspikel/ti99/tms9919.htm) provided three square-wave voices and a noise channel. Each simulated console beep lasts ten video frames at about 1,398 Hz, the NTSC chip clock divided by 32 and then by 80. The 48 kHz mono startup track combines those beeps with synthesized mechanical sounds. Muting it leaves the cartridge data intact.

## Playing Firefly

Press **Space** or tap the screen to start. The firefly bounces automatically. Steer with **←** and **→**, or hold the left or right side of the screen. Dodge the spiders and aim for the pink flower. It moves to the next leaf each time you climb. Each new height earns 100 points, for a perfect score of 1,500 across three ponds.

[Firefly](../src/firefly.js) draws 256 × 192 pixels using a browser approximation of the [TMS9918A](https://www.unige.ch/medecine/nouspikel/ti99/tms9918a.htm) palette. Two single-color sprites give each creature its two colors. The spiders occupy different rows so the firefly can pass either one within the chip’s four-sprite limit per scanline. The [game effects](../src/arcade-audio.js) change pitch in steps every sixtieth of a second and add a burst of noise when you lose a life.

[Game tests](../tests/firefly.test.js) check the graphics and play through all three ponds. [Cartridge tests](../tests/cartridge.test.js) check damaged data, screen order and beep timing.
