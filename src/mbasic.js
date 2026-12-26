// A small, in-memory BASIC-80 interpreter for the museum. Its only I/O
// is a line of text in either direction. Programs never become JavaScript.
class BasicError extends Error {}
function fail(message = 'Syntax error') {
  throw new BasicError(message);
}
function numeric(x) {
  if (typeof x !== 'number') fail('Type mismatch');
  if (Number.isNaN(x)) fail('Illegal function call');
  if (Math.abs(x) > 1.7e38) fail('Overflow');
  return x;
}
function string(x) {
  if (typeof x !== 'string') fail('Type mismatch');
  if (x.length > 255) fail('String too long');
  return x;
}
function count(x, min = 0) {
  const n = Math.round(numeric(x));
  if (n < min || n > 255) fail('Illegal function call');
  return n;
}
function format(n) {
  return (
    (numeric(n) < 0 ? '' : ' ') +
    String(+n.toPrecision(7))
      .replace(/^(-?)0\./, '$1.')
      .toUpperCase()
  );
}

const functions = {
  ABS: Math.abs,
  INT: Math.floor,
  FIX: Math.trunc,
  SGN: Math.sign,
  SQR: Math.sqrt,
  SIN: Math.sin,
  COS: Math.cos,
  TAN: Math.tan,
  ATN: Math.atan,
  LOG: Math.log,
  EXP: Math.exp,
};
function call(name, args) {
  const [a, b, c] = args;
  const min = ['LEFT$', 'RIGHT$', 'MID$', 'STRING$'].includes(name) ? 2 : 1;
  if (args.length !== min && !(name === 'MID$' && args.length === 3)) fail();
  if (Object.hasOwn(functions, name)) return numeric(functions[name](numeric(a)));
  switch (name) {
    case 'LEN':
      return string(a).length;
    case 'ASC':
      return numeric(string(a).charCodeAt(0));
    case 'CHR$':
      return String.fromCharCode(count(a));
    case 'STR$':
      return format(a);
    case 'VAL':
      return numeric(parseFloat(string(a)) || 0);
    case 'LEFT$':
      return string(a).slice(0, count(b));
    case 'RIGHT$':
      return string(a).slice(Math.max(0, a.length - count(b)));
    case 'MID$':
      return string(a)
        .slice(count(b, 1) - 1)
        .slice(0, c === undefined ? 255 : count(c));
    case 'SPC':
    case 'SPACE$':
      return ' '.repeat(count(a));
    case 'STRING$':
      return (typeof b === 'string' ? b[0] || '' : String.fromCharCode(count(b))).repeat(count(a));
    case 'RND':
      numeric(a);
      return Math.random();
    default:
      fail();
  }
}

const precedence = {
  OR: 1,
  AND: 2,
  '=': 4,
  '<>': 4,
  '>': 4,
  '<': 4,
  '<=': 4,
  '>=': 4,
  '+': 5,
  '-': 5,
  MOD: 6,
  '\\': 7,
  '*': 8,
  '/': 8,
  '^': 10,
};
function binary(op, a, b) {
  if (typeof a !== typeof b) fail('Type mismatch');
  if (op === '+' && typeof a === 'string') return string(a + b);
  if (precedence[op] === 4) {
    const yes = { '=': a === b, '<>': a !== b, '<': a < b, '>': a > b, '<=': a <= b, '>=': a >= b };
    return yes[op] ? -1 : 0;
  }
  numeric(a);
  numeric(b);
  if (op === '\\' || op === 'MOD') {
    a = Math.round(a);
    b = Math.round(b);
  }
  if (['/', '\\', 'MOD'].includes(op) && !b) fail('Division by zero');
  switch (op) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case '*':
      return a * b;
    case '/':
      return a / b;
    case '^':
      return a ** b;
    case '\\':
      return Math.trunc(a / b);
    case 'MOD':
      return a % b;
    case 'AND':
      return a & b;
    case 'OR':
      return a | b;
  }
}

const literal = /^(?:\d+\.?\d*|\.\d+)(?:E[+-]?\d+)?$/i;
const identifier = /^[A-Z][A-Z0-9]*\$?$/;
function tokenize(line) {
  const words = [];
  for (const [text] of line.matchAll(
    /"(?:[^"]|"")*"|(?:\d+\.?\d*|\.\d+)(?:E[+-]?\d+)?|[A-Z][A-Z0-9]*\$?|<=|>=|<>|\S/gi,
  )) {
    const word = text.startsWith('"') ? text : text.toUpperCase();
    if (word === 'REM' || word === "'") break;
    words.push(word);
  }
  return words;
}

export function createBasic(write) {
  const program = new Map(),
    vars = new Map();
  let pending = null,
    line = 0;

  function assign(name, value) {
    if (!vars.has(name) && vars.size >= 256) fail('Out of memory');
    vars.set(name, name.endsWith('$') ? string(value) : numeric(value));
  }

  // A generator suspends the actual instruction pointer and loop stack for INPUT.
  // Fuel and output quotas survive suspension, including jumps back to earlier lines.
  function* execute(direct) {
    const numbers = [...program.keys()].sort((a, b) => a - b);
    const rows = [0, ...numbers];
    const labels = new Map(numbers.map((n, i) => [n, i + 1]));
    const tokens = [tokenize(direct)];
    const loops = [],
      returns = [];
    // Row zero is the direct command. Only RUN and explicit jumps can
    // enter stored code, so immediate commands never fall through into it.
    let row = 0,
      pos = 0,
      fuel = 60000,
      output = 256,
      buffer = '';
    const emit = (s) => {
      if (--output < 0) fail('Output limit');
      write(s);
    };
    function append(text) {
      buffer += text;
      while (buffer.length > 80) {
        emit(buffer.slice(0, 80));
        buffer = buffer.slice(80);
      }
    }
    function flush() {
      emit(buffer);
      buffer = '';
    }
    function move(index, offset = 0) {
      row = index;
      pos = offset;
      line = rows[row];
      tokens[row] ??= tokenize(program.get(line));
    }
    const peek = () => tokens[row][pos];
    const done = () => !peek() || peek() === ':' || peek() === 'ELSE';
    function read() {
      if (--fuel < 0) fail('Execution limit');
      if (!peek()) fail();
      return tokens[row][pos++];
    }
    function take(word) {
      if (peek() !== word) return false;
      read();
      return true;
    }
    function need(word) {
      if (!take(word)) fail();
    }
    function variable() {
      const name = read();
      if (!identifier.test(name)) fail();
      return name;
    }
    function target() {
      if (!/^\d+$/.test(peek())) fail();
      const index = labels.get(Number(read()));
      if (!index) fail('Undefined line number');
      return index;
    }
    function atom() {
      if (take('-')) return -numeric(expression(9));
      if (take('+')) return numeric(expression(9));
      if (take('NOT')) return ~numeric(expression(3));
      if (take('(')) {
        const value = expression();
        need(')');
        return value;
      }
      if (literal.test(peek())) return numeric(Number(read()));
      if (peek()?.startsWith('"')) {
        const s = read();
        if (s.length < 2) fail();
        return s.slice(1, -1).replaceAll('""', '"');
      }
      const name = variable();
      if (take('(')) {
        const args = [expression()];
        while (take(',')) args.push(expression());
        need(')');
        return call(name, args);
      }
      if (name === 'RND') return Math.random();
      return vars.get(name) ?? (name.endsWith('$') ? '' : 0);
    }
    function expression(min = 1) {
      let value = atom();
      while (precedence[peek()] >= min) {
        const op = read();
        const rhs = expression(precedence[op] + (op === '^' ? 0 : 1));
        value = binary(op, value, rhs);
        if (typeof value === 'number') numeric(value);
      }
      return value;
    }
    function nextLine() {
      if (!row || row === numbers.length) return false;
      move(row + 1);
      return true;
    }
    function skipLoop() {
      let depth = 1;
      while (depth) {
        while (!peek()) if (!nextLine()) fail('FOR without NEXT');
        if (take('FOR')) depth++;
        else if (take('NEXT')) {
          depth--;
          if (!done()) variable();
        } else read();
      }
    }
    while (true) {
      if (!peek() || peek() === 'ELSE') {
        if (!nextLine()) break;
        continue;
      }
      if (take(':')) continue;
      if (take('END')) break;
      if (take('STOP')) fail('Break');
      if (take('IF')) {
        const test = numeric(expression());
        need('THEN');
        if (done()) fail();
        if (!test) {
          while (peek() && !take('ELSE')) read();
        }
        if (literal.test(peek())) move(target());
        continue;
      }
      if (peek() === 'GOTO' || peek() === 'GOSUB') {
        const sub = read() === 'GOSUB';
        const destination = target();
        if (!done()) fail();
        if (sub) {
          if (returns.length >= 32) fail('Out of memory');
          returns.push([row, pos]);
        }
        move(destination);
        continue;
      }
      if (take('RETURN')) {
        if (!returns.length) fail('RETURN without GOSUB');
        move(...returns.pop());
        continue;
      }
      if (take('PRINT') || take('?')) {
        let newline = true;
        while (!done()) {
          if (take(';')) newline = false;
          else if (take(',')) {
            if (buffer.length >= 70) flush();
            else append(' '.repeat(14 - (buffer.length % 14)));
            newline = false;
          } else {
            const value = expression();
            append(typeof value === 'number' ? format(value) + ' ' : value);
            newline = true;
          }
        }
        if (newline) flush();
      } else if (take('INPUT')) {
        let prompt = '? ';
        if (peek()?.startsWith('"')) {
          const text = atom();
          if (take(',')) prompt = text;
          else {
            need(';');
            prompt = text + '? ';
          }
        }
        const name = variable();
        if (!done()) fail();
        while (true) {
          emit(buffer + prompt);
          buffer = '';
          const answer = (yield).trim();
          if (name.endsWith('$')) {
            assign(name, answer.replace(/^"(.*)"$/, '$1'));
            break;
          }
          if (literal.test(answer.replace(/^[+-]/, ''))) {
            assign(name, Number(answer));
            break;
          }
          emit('?Redo from start');
        }
      } else if (take('FOR')) {
        const name = variable();
        need('=');
        const first = numeric(expression());
        need('TO');
        const last = numeric(expression());
        const step = take('STEP') ? numeric(expression()) : 1;
        if (!done()) fail();
        assign(name, first);
        const old = loops.findIndex((loop) => loop.name === name);
        if (old >= 0) loops.length = old;
        if (loops.length >= 32) fail('Out of memory');
        if (step < 0 ? first < last : first > last) skipLoop();
        else loops.push({ name, last, step, row, pos });
      } else if (take('NEXT')) {
        const loop = loops.at(-1);
        if (!loop || (!done() && variable() !== loop.name)) fail('NEXT without FOR');
        const { name, step, last } = loop;
        const value = vars.get(name) + step;
        assign(name, value);
        if (step < 0 ? value >= last : value <= last) move(loop.row, loop.pos);
        else loops.pop();
      } else if (take('RUN')) {
        const start = done() ? 1 : target();
        if (!done()) fail();
        vars.clear();
        loops.length = returns.length = 0;
        if (!numbers.length) break;
        move(start);
        continue;
      } else if (take('LIST')) {
        const start = /^\d+$/.test(peek()) ? Number(read()) : 0;
        const end = take('-') ? (done() ? 65529 : Number(read())) : start || 65529;
        if (!Number.isInteger(end) || !done()) fail();
        for (const n of numbers) if (n >= start && n <= end) emit(n + ' ' + program.get(n));
      } else if (take('NEW')) {
        if (!done()) fail();
        program.clear();
        vars.clear();
        break;
      } else {
        take('LET');
        const name = variable();
        need('=');
        assign(name, expression());
      }
      if (!done()) fail();
    }
    if (buffer) flush();
  }

  function submit(text) {
    try {
      if (typeof text !== 'string' || text.length > 255) fail('Line too long');
      if (!pending) {
        line = 0;
        const source = text.trim();
        if (!source) return;
        const edit = /^(\d+)\s*(.*)$/.exec(source);
        if (edit) {
          const n = Number(edit[1]);
          if (!n || n > 65529) fail('Illegal function call');
          if (!edit[2]) program.delete(n);
          else {
            if (!program.has(n) && program.size >= 256) fail('Out of memory');
            let size = edit[2].length;
            for (const [other, code] of program) if (other !== n) size += code.length;
            if (size > 31 * 1024) fail('Out of memory');
            program.set(n, edit[2]);
          }
          return;
        }
        pending = execute(source);
      }
      if (!pending.next(text).done) return;
    } catch (error) {
      if (!(error instanceof BasicError)) throw error;
      write(error.message + (line ? ' in ' + line : ''));
    }
    pending = null;
    line = 0;
    write('Ok');
  }
  return {
    submit,
    get waiting() {
      return pending !== null;
    },
    break() {
      if (pending) {
        pending = null;
        write('Break' + (line ? ' in ' + line : ''));
        line = 0;
        write('Ok');
      }
    },
  };
}
