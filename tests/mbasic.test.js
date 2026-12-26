import test from 'node:test';
import assert from 'node:assert/strict';
import { createBasic } from '../src/mbasic.js';

function session() {
  const output = [];
  const basic = createBasic((line) => output.push(line));
  function enter(...lines) {
    for (const line of lines) basic.submit(line);
    return output.splice(0);
  }
  return { basic, enter };
}

test('direct mode prints signed numeric fields and preserves case, punctuation and quotes', () => {
  const { enter } = session();
  assert.deepEqual(enter('print "Kaypro: ""Ten"""'), ['Kaypro: "Ten"', 'Ok']);
  assert.deepEqual(enter('LET x=7: ? x*6; "answers"'), [' 42 answers', 'Ok']);
  assert.deepEqual(enter('? (X-2)^2; -2^2; 2^-1'), [' 25 -4  .5 ', 'Ok']);
  assert.deepEqual(enter('? 1.1E2 MOD 9; 9\\2; 3 > 2 AND NOT 0'), [' 2  4 -1 ', 'Ok']);
  assert.deepEqual(enter('? "A","B"'), ['A             B', 'Ok']);
  assert.deepEqual(enter('PRINT'), ['', 'Ok']);
  assert.deepEqual(enter('? STRING$(80,65)'), ['A'.repeat(80), 'Ok']);
});

test('common numeric and string functions work in expressions and nested calls', () => {
  const { enter } = session();
  assert.deepEqual(enter('X$="Kaypro": ? LEFT$(X$,3)+MID$(X$,4,1)+RIGHT$(X$,2)'), ['Kaypro', 'Ok']);
  assert.deepEqual(enter('? LEN(X$); X$="kaypro"; ASC("A")'), [' 6  0  65 ', 'Ok']);
  assert.deepEqual(enter('? CHR$(75);STRING$(3,"*");STR$(VAL("12"))'), ['K*** 12', 'Ok']);
  assert.deepEqual(enter('? SQR(ABS(-16));INT(-1.5);FIX(-1.5);SIN(0)'), [' 4 -2 -1  0 ', 'Ok']);
});

test('numbered lines edit silently, LIST sorts, and RUN clears variables', () => {
  const { enter } = session();
  assert.deepEqual(enter('30 END', '20 PRINT X', '10 X=X+5', '15 REM outdated', '15'), []);
  assert.deepEqual(enter('LIST'), ['10 X=X+5', '20 PRINT X', '30 END', 'Ok']);
  assert.deepEqual(enter('20 ? X*2', 'LIST 20-30'), ['20 ? X*2', '30 END', 'Ok']);
  assert.deepEqual(enter('RUN', 'RUN', 'RUN 20'), [' 10 ', 'Ok', ' 10 ', 'Ok', ' 0 ', 'Ok']);
  assert.deepEqual(enter('NEW', 'LIST'), ['Ok', 'Ok']);
});

test('nested loops, STEP, IF branches and subroutine calls resume at the next statement', () => {
  const { enter } = session();
  enter(
    '10 FOR I=3 TO 1 STEP -1',
    '20 FOR J=1 TO 2:GOSUB 100:NEXT J',
    '30 NEXT I:END',
    '100 IF I=J THEN PRINT "MATCH" ELSE PRINT I*J',
    '110 RETURN',
  );
  assert.deepEqual(enter('RUN'), [' 3 ', ' 6 ', ' 2 ', 'MATCH', 'MATCH', ' 2 ', 'Ok']);
  assert.deepEqual(enter('FOR K=2 TO 1:FOR M=1 TO 2:PRINT "NO":NEXT M:NEXT K:PRINT "OK"'), ['OK', 'Ok']);
  enter('NEW', '10 N=N+1', '20 IF N<4 THEN 10', '30 IF N<>4 THEN ? "NO":GOTO 10', '40 PRINT N');
  assert.deepEqual(enter('RUN'), [' 4 ', 'Ok']);
});

test('INPUT waits through invalid replies, resumes the next statement and supports break', () => {
  const { basic, enter } = session();
  assert.deepEqual(enter('10 INPUT "RADIUS";R', '20 PRINT R*R', 'RUN'), ['RADIUS? ']);
  assert.equal(basic.waiting, true);
  assert.deepEqual(enter('abc'), ['?Redo from start', 'RADIUS? ']);
  assert.deepEqual(enter('5'), [' 25 ', 'Ok']);
  assert.equal(basic.waiting, false);
  assert.deepEqual(enter('INPUT N$: ? "HI ";N$', 'Kim'), ['? ', 'HI Kim', 'Ok']);
  enter('RUN');
  basic.break();
  assert.equal(basic.waiting, false);
  assert.deepEqual(enter('PRINT 3'), ['Break in 10', 'Ok', ' 3 ', 'Ok']);
});

test('syntax and arithmetic errors report a location then leave a usable prompt', () => {
  const { enter } = session();
  for (const [command, error] of [
    ['10 GOTO 404', 'Undefined line number'],
    ['10 ? 1/0', 'Division by zero'],
    ['10 A$=4', 'Type mismatch'],
    ['10 NEXT', 'NEXT without FOR'],
    ['10 ? SQR(-1)', 'Illegal function call'],
    ['10 ? 100^100', 'Overflow'],
    ['10 ? "NO END', 'Syntax error'],
    ['10 PRINT (1+2', 'Syntax error'],
    ['10 A = window.document', 'Syntax error'],
  ])
    assert.deepEqual(enter(command, 'RUN'), [error + ' in 10', 'Ok']);
  assert.deepEqual(enter('? 6*7'), [' 42 ', 'Ok']);
});

test('runaway programs, output, stack depth and oversized values have bounded costs', () => {
  const { enter } = session();
  assert.deepEqual(enter('10 GOTO 10', 'RUN'), ['Execution limit in 10', 'Ok']);
  assert.deepEqual(enter('10 GOSUB 10', 'RUN'), ['Out of memory in 10', 'Ok']);
  const flood = enter('10 ? "A":GOTO 10', 'RUN');
  assert.equal(flood.length, 258);
  assert.deepEqual(flood.slice(-2), ['Output limit in 10', 'Ok']);
  assert.deepEqual(enter('10 A$=STRING$(200,65):? A$+A$', 'RUN'), ['String too long in 10', 'Ok']);
  assert.deepEqual(enter('X'.repeat(256)), ['Line too long', 'Ok']);
  assert.deepEqual(enter('NEW', '? "READY"'), ['Ok', 'READY', 'Ok']);
});
