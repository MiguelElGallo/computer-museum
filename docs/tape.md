# What you hear when Star Run loads

A single action combines the Atari's read prompt, the recorder's Play key and the computer's Return key. These were separate steps on the [Atari XE](https://www.atarimania.com/documents/Atari-XE-System-Keyboard-Manual.pdf#page=11). Listen for a half-second beep, a mechanical clack and three longer bursts separated by short pauses.

The tape carries 240 bytes of original game data. The first record carries 128 bytes and the second carries 112. The third signals the end of the file. The browser supplies the game engine. The decoded bytes supply the palette, spacecraft and course. This is a working audio transport for the exhibit's own data format. It cannot boot an unmodified Atari or run commercial tapes.

## Two sounds in one recording

- **Tape data.** The recorder decodes the right channel of a stereo cassette. The computer uses 3,995 Hz for a zero and 5,327 Hz for a one. The left channel can carry ordinary audio. See [Atari Home Computer Technical Reference Notes, Appendix K](https://www.atarimania.com/documents/atari-800-technical-reference-notes.pdf#page=196).
- **Television.** The Atari's operating system can make the serial receive clock audible via POKEY, the sound and I/O chip. After each pair of speed markers, timer 4 toggles the output 19 times per byte, holding its state between bytes. At 60 bytes per second this produces prominent components at 570 and 630 Hz. The tests check both peaks. See the [SIO listing on page 53 and cassette beep routine on page 76](https://manuals.plus/m/aa6fa84297d59cb6c6e12ad18f39e1b170da9e843867a4a8a55502f30bb0cdf2) and [Altirra Hardware Reference Manual, asynchronous receive timing](https://www.atari800xl.eu/docs/reference/altirra-hardware-reference-manual.pdf#page=117).

The audible mix approximates the TV speaker, prompt, key sounds, motor, hiss, tape-speed fluctuations and faint data bleed. All sounds are synthesized. This is a reconstruction without calibration against a specific physical recorder or TV.

## Timing and verification

[De Re Atari, Appendix C](https://www.atarimania.com/documents/De-Re-Atari.pdf#page=189) specifies the record layout. Each byte takes ten bit periods including a zero start bit, eight bits sent least significant first, and a one stop bit. At 600 baud a 132-byte record lasts 2.2 seconds. Two `55` sync bytes precede the control byte, 128 data bytes and an end-around-carry checksum. The control byte is `FC` for full records, `FA` for partial records and `FE` for the final record. The last data byte of a partial record gives its length.

The exhibit shortens the initial 20-second leader to 1.25 seconds. Each record still gets its 0.25-second pre-record tone. The complete sequence runs for 9.70 seconds, or 28.45 seconds with the full leader. Both modes use standard data speed.

`createTape(payload)` renders a clean track and an audible mix at 48 kHz. Calling `decode()` measures the two tone frequencies in each 80-sample bit of the mix using [windowed frequency detection](https://www.atari800xl.eu/docs/reference/altirra-hardware-reference-manual.pdf#page=456). The decoder knows the exhibit's record timing in advance. It checks framing, sync, record types, checksums and EOF. It requires neither microphone access nor audible playback.

Run `node --test tests/tape.test.js` from the repository root to verify the waveform, corrupt a data bit and test signal loss. To compare the two signal paths, run this from the same directory. The clean data track has a strong continuous high tone, so start with the volume low.

```sh
node --input-type=module <<'JS'
import { writeFileSync } from 'node:fs'
import { payload } from './src/game.js'
import { createTape, encodeWav } from './src/tape.js'

const tape = createTape(payload, { fullLeader: true })
writeFileSync('star-run-room.wav', encodeWav(tape))
writeFileSync('star-run-data.wav', encodeWav({ sampleRate: tape.sampleRate, pcm: tape.track }))
console.log(tape.decode().length, 'bytes received')
JS
```
