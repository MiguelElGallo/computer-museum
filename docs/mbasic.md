# Room 06 · Programming the Kaypro 10

The [Kaypro 10 User Guide, page 51](https://retronik.silicium.org/DOCUMENTS/Info/Kaypro/NLS%20Kaypro%2010%20User%20Guide%20%28NLS%201983.05%29.pdf#page=58) describes starting the Microsoft BASIC-80 interpreter from CP/M user area 7 with `MBASIC`. Choose **Start BASIC** in [Room 06](https://miguelelgallo.github.io/computer-museum/#kaypro) to run those steps automatically.

The six-second simulation plays the sound of the drive spinning up, heads seeking and keys being pressed. The red drive-ready lamp stays on after startup. The green screen shows a simulated CP/M session and a browser-based BASIC prompt. The 31,744 bytes on the startup screen refer to the exhibit’s program size limit.

## Try it at the Ok prompt

Type `PRINT 6*7` and press Return. The result appears immediately. A line that begins with a number stays in memory instead. Enter this short program one line at a time.

```basic
10 INPUT "YOUR NAME";N$
20 FOR I=1 TO 3
30 PRINT I;"HELLO ";N$
40 NEXT I
RUN
```

Type your name when the program asks for it. To change the greeting, enter `30 PRINT I;"WELCOME ";N$` and use `RUN` again. Use `LIST` to see the program, a line number on its own to delete that line, or `NEW` to clear the program and variables.

## Supported features

The [browser interpreter](../src/mbasic.js) implements a subset of BASIC-80. Use spaces around keywords, double quotes for text, a trailing `$` for string variables and a colon between statements.

- `PRINT` or `?`, single-variable `INPUT`, optional `LET`, `REM` and apostrophe comments
- `IF … THEN … ELSE`, `FOR … TO … STEP`, `NEXT`, `GOTO`, `GOSUB`, `RETURN`, `STOP` and `END`
- Arithmetic, comparisons, `AND`, `OR`, `NOT`, and functions including `INT`, `SQR`, `ABS`, `SIN`, `RND`, `LEN`, `LEFT$`, `RIGHT$`, `MID$`, `STR$`, `VAL`, `ASC` and `CHR$`

You can change views without losing your work. Resetting the Kaypro or leaving the room clears memory. It provides no file access, arrays, machine code or CP/M shell. Numbers use browser arithmetic. To keep the page responsive, each run has a budget of 60,000 token reads and 256 output lines. Source is limited to 256 numbered lines and 31 KiB of ASCII text. Each input line or string can contain up to 255 characters.
