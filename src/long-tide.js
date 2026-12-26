const opening =
  'You keep the light. At dawn the last ferry, Wren, goes for scrap unless you can find her another job.\n\nSix-year-old Nell is drawing a boat in chalk on the pier. Your pocket radio crackles. "Keeper? It\'s Nell. I\'m thirty-six. Can you hear me?"\n\nThree years mark the dial. TUNE it or go EAST to the pier.';
const years = ['1987', '2017', '2047'];
const places = ['Boatyard', 'Lantern Room', 'Ferry Pier'];
const exits = ['EAST to the light.', 'WEST to the yard. EAST to the pier.', 'WEST to the light.'];

// Each row is a different year at the same three points along the shore.
const scenes = [
  [
    "A man is painting a dotted line along Wren's deck. He has left a neat little gap for a sleeping gull.",
    'Your lamp sweeps the bay. The captain waits on the radio for your decision. Two voices are coming through the static. One is at the pier in 2017, one in the yard in 2047.',
    'Nell is lying on her stomach, busy with a stub of blue chalk. She pats the plank beside her. LISTEN.',
  ],
  [
    'A blackberry bush has taken the shape of the boat it grew over. The tide comes in through a hole where the engine was.',
    'The lamp turns all by itself. Somebody has put a small brass plaque on your chair. Through the glass you see a woman waving from the pier.',
    'A woman in a yellow coat is counting lights on the islands. A piece of blue chalk peeks out of her pocket. "Keeper?" It really is Nell. LISTEN.',
  ],
  [
    'The sheds stand knee-deep in the bay. An old woman in a mended yellow coat is rinsing an apple pip in a teacup. Nell beckons. LISTEN.',
    'The sea has climbed the spiral stairs. A pearly line of little shells marks the step where you used to leave your boots. A yellow coat moves in the yard.',
    'The pier has learned to float. A child playing hopscotch waits for the swell to bring the next square within reach.',
  ],
];

const voices = [
  '"I drew Wren a nice long wake. Look how far she gets to go." The blue line runs off the end of the pier.\n\nTry TUNE here. The dial will take you to 2017.',
  '"They closed the island schools. Now I teach over the radio. I know every voice and hardly a face. Oh, if I had Wren I could take the school to them."\n\nYou write SCHOOL in your log.',
  '"Salt got the last apple tree. I could sell Wren\'s engine for good earth. Set her hull here, above the tide. Grow a whole orchard in her."\n\nYou write GARDEN in your log.',
];

const endings = {
  school:
    '"Keep the engine," you tell the captain. "We need a school."\n\nSixty years later, Nell takes the class roll one last time. Before she can put the book away, a small voice calls her name.\n\n"Here," she says, and twenty faces turn to look at her.\n\nThe End',
  garden:
    '"Sell the engine," you tell the captain. "Buy earth."\n\nSixty years later, Nell cuts the first apple of autumn into twenty thin slices. The children eat in silence. One holds up a pip.\n\n"Is there enough room in the boat for another tree?"\n\nThe End',
};

export function createStory() {
  let time = 0;
  let place = 1;
  let school = false;
  let garden = false;
  let ending = '';
  let previous = 'look';

  function hint() {
    if (ending) return 'RESTART to try another future.';
    if (!school)
      return 'Find Nell on the Ferry Pier in 2017 and LISTEN. The pier is EAST of the light. TUNE changes the year.';
    if (!garden)
      return 'Find Nell in the Boatyard in 2047 and LISTEN. The yard is WEST of the light. TUNE changes the year.';
    if (time || place !== 1)
      return 'Take both ideas back to the Lantern Room in 1987. TUNE changes the year.';
    return 'The captain needs your answer. Choose SCHOOL to keep Wren sailing or GARDEN to plant an orchard in her hull.';
  }

  function notes() {
    const pages = [];
    if (school) pages.push('2017. SCHOOL. Sail from island to island. Keep the engine.');
    if (garden) pages.push('2047. GARDEN. Grow apples above the salt. Sell the engine.');
    if (!pages.length) pages.push('My log is empty. I carry a pencil and a pocket radio.');
    return pages.join('\n') + '\n\n' + hint();
  }

  function look() {
    if (ending) return ending;
    if (!time && place === 1 && school && garden)
      return 'The lamp swings out to sea. Wren sounds her whistle. "Well, Keeper?"\n\n' + hint();
    return scenes[time][place] + '\n\n' + exits[place];
  }

  function atNell() {
    return place === (time === 2 ? 0 : 2);
  }

  function listen(toCaptain) {
    if (toCaptain && (time || place !== 1))
      return 'The captain waits for your call from the Lantern Room in 1987.\n\n' + hint();
    if (!atNell()) {
      if (!time && place === 1)
        return 'The captain clears his throat. "She\'s yours if you can put her to work."\n\n' + hint();
      return (
        'A gull shrieks in your ear. Nell is ' +
        (time === 2 ? 'in the yard to the WEST.' : 'on the pier to the EAST.')
      );
    }
    if (!time) return voices[0];
    if (time === 1) school = true;
    if (time === 2) garden = true;
    return voices[time] + '\n\n' + hint();
  }

  function examine(noun) {
    if (/^(radio|dial|pocket radio)$/.test(noun))
      return 'The dial reads 1987, 2017, 2047. TUNE turns it one click and takes you along. You can also name a year, like TUNE 2047.';
    if (/^(log|notes|book|logbook)$/.test(noun)) return notes();
    if (place === 2 && time === 2 && /^(child|hopscotch)$/.test(noun))
      return 'Six chalk squares. The last one is a boat. The child lands in it on one foot.';
    if (/^(nell|girl|woman|child|teacher|coat|chalk)$/.test(noun)) {
      if (!atNell())
        return time === 2
          ? 'Nell is in the boatyard now. Go WEST.'
          : 'Look for Nell on the pier to the EAST.';
      return [
        'A chalk ferry with twenty round windows. From each one a little hand waves. LISTEN to Nell.',
        'There is a white print of a small hand on the back of her coat. LISTEN to Nell.',
        'Stitched in blue on the cuff of her coat, a little boat with twenty windows. LISTEN to Nell.',
      ][time];
    }
    if (/^(wren|ferry|ship|boat|hull|engine)$/.test(noun))
      return [
        'A shallow draught and room for twenty. The captain says the engine alone is worth a little fortune.',
        'A blackberry ripens over the spot where the captain used to stand. Wren never sailed again after 1987.',
        'A rusty anchor is all that remains of Wren. You could still change this. ' + hint(),
      ][time];
    if (place === 1 && /^(light|lamp|chair|plaque|stairs|tower)$/.test(noun))
      return [
        'You have climbed these stairs every night for thirty years. Tonight is your last shift.',
        'The plaque reads "Seat of the last keeper, 1957-1987". The cushion still bears your shape.',
        'Two green crabs have taken turns keeping the light. One is asleep in your chair.',
      ][time];
    if (place === 0 && time === 2 && /^(apple|pip|seed|teacup|cup)$/.test(noun))
      return 'A white root curls out of the brown pip. There is still time. LISTEN to Nell.';
    if (/^(around|room|here|yard|pier|sea|bay|harbor)$/.test(noun)) return look();
    return 'Try EXAMINE RADIO, LOOK around or type HINT.';
  }

  // Keep the next step first, including if the player heard the older Nell first.
  function suggestions() {
    if (ending) return ['RESTART', 'LOOK', 'NOTES'];
    if (school && garden && !time && place === 1) return ['SCHOOL', 'GARDEN', 'NOTES'];
    const options = ['TUNE', place === 2 ? 'LISTEN' : 'EAST', place === 0 ? 'LISTEN' : 'WEST'];
    let next = 'TUNE';
    if (!school && time === 1) next = atNell() ? 'LISTEN' : 'EAST';
    if (school && !garden && time === 2) next = atNell() ? 'LISTEN' : 'WEST';
    if (school && garden && place !== 1) next = place === 2 ? 'WEST' : 'EAST';
    return [next, ...options.filter((item) => item !== next)];
  }

  function submit(line) {
    let input = String(line)
      .toLowerCase()
      .replace(/[^a-z0-9?]+/g, ' ')
      .replace(/\b(the|a|to|at|my)\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (input === 'again' || input === 'g') input = previous;
    if (input) previous = input;
    if (/^(restart|reset|start over)$/.test(input)) {
      previous = 'look';
      time = 0;
      place = 1;
      school = garden = false;
      ending = '';
      return opening;
    }
    if (/^(notes|log|i|inventory|read log|read notes)$/.test(input)) return notes();
    if (/^(hint|hints|clue)$/.test(input)) return hint();
    if (/^(help|h|\?)$/.test(input))
      return (
        'Walk EAST or WEST (E or W). LOOK, EXAMINE RADIO (X RADIO), TUNE, LISTEN to Nell, read NOTES or ask for a HINT. RESTART begins again.\n\n' +
        hint()
      );
    if (/^(look|l|look around)$/.test(input)) return look();
    if (ending) return hint();
    if (/^(school|schoolboat|garden|orchard)$/.test(input)) {
      if (!school || !garden || time || place !== 1) return hint();
      ending = /^(school|schoolboat)$/.test(input) ? endings.school : endings.garden;
      return ending;
    }
    if (/^(listen|hear|talk|ask|speak|call)( (nell|radio|woman|girl|captain))?$/.test(input))
      return listen(input.endsWith('captain'));
    const turn = /^(?:tune|turn|use|dial)(?: radio)?(?: dial)?(?: (\d+))?$/.exec(input);
    if (turn) {
      if (turn[1] && !years.includes(turn[1])) return examine('radio');
      time = turn[1] ? years.indexOf(turn[1]) : (time + 1) % years.length;
      return 'Click. ' + years[time] + '.\n\n' + look();
    }
    const walk = /^(?:(?:go|walk|move) )?(east|e|west|w)$/.exec(input);
    if (walk) {
      const destination = place + (walk[1][0] === 'e' ? 1 : -1);
      if (!places[destination]) return 'Deep water bars your way. ' + exits[place];
      place = destination;
      return look();
    }
    const inspect = /^(?:x|look|examine|inspect|read) (.+)$/.exec(input);
    if (inspect) return examine(inspect[1]);
    return 'Try ' + suggestions().join(', ') + ' or HELP.';
  }

  return {
    submit,
    get opening() {
      return opening;
    },
    get location() {
      return places[place];
    },
    get year() {
      return years[time];
    },
    get suggestions() {
      return suggestions();
    },
    get ended() {
      return Boolean(ending);
    },
  };
}
