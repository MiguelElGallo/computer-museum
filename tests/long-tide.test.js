import test from 'node:test';
import assert from 'node:assert/strict';
import { createStory } from '../src/long-tide.js';

function play(commands) {
  const story = createStory();
  for (const command of commands) story.submit(command);
  return story;
}

test('the keeper travels in place through three versions of each part of the harbor', () => {
  const story = createStory();
  assert.match(story.opening, /TUNE/);
  assert.deepEqual(story.suggestions, ['TUNE', 'EAST', 'WEST']);
  const scenes = new Set();
  for (const year of ['1987', '2017', '2047']) {
    assert.equal(story.year, year);
    for (const [command, place] of [
      ['L', 'Lantern Room'],
      ['Go EAST.', 'Ferry Pier'],
      ['w', 'Lantern Room'],
      ['west', 'Boatyard'],
    ]) {
      const room = story.submit(command);
      assert.equal(story.location, place);
      assert.equal(room, story.submit('LOOK'));
      scenes.add(room);
    }
    assert.match(story.submit('w'), /EAST/);
    story.submit('e');
    story.submit('turn the dial');
    assert.equal(story.location, 'Lantern Room');
  }
  assert.equal(scenes.size, 9);
  assert.equal(story.year, '1987');
  assert.match(story.submit('notes'), /empty/);
});

test('both endings are distinct and playable by touch, then RESTART clears the log', () => {
  const story = createStory();
  for (const [answer, detail] of [
    ['SCHOOL', /class roll/],
    ['GARDEN', /apple/],
  ]) {
    for (const tap of [
      'TUNE',
      'EAST',
      'LISTEN',
      'TUNE',
      'WEST',
      'WEST',
      'LISTEN',
      'EAST',
      'TUNE',
      answer,
    ]) {
      assert.ok(story.suggestions.includes(tap), tap);
      assert.equal(story.ended, false);
      story.submit(tap);
    }
    assert.equal(story.ended, true);
    assert.match(story.submit('LOOK'), detail);
    assert.match(story.submit('LOOK'), /The End/);
    assert.ok(story.suggestions.includes('RESTART'));
    assert.equal(story.submit('RESTART'), story.opening);
    assert.equal(story.ended, false);
    assert.match(story.submit('notes'), /empty/);
  }
});

test('AGAIN repeats a command without erasing the keeper’s notes', () => {
  const story = play(['TUNE', 'EAST', 'LISTEN', 'TUNE', 'AGAIN']);
  assert.equal(story.year, '1987');
  assert.equal(story.location, 'Ferry Pier');
  assert.match(story.submit('NOTES'), /SCHOOL/);
  assert.match(story.submit('g'), /SCHOOL/);
});

test('a visit to 2047 first works, but the decision needs both voices and the 1987 tower', () => {
  const story = play(['w', 'TUNE 2047', 'Talk to Nell!']);
  assert.match(story.submit('read the log'), /GARDEN/);
  story.submit('e');
  story.submit('tune');
  assert.match(story.submit('garden'), /2017/);
  story.submit('turn radio');
  story.submit('e');
  assert.match(story.submit('listen to the woman'), /SCHOOL/);
  assert.match(story.submit('garden'), /Lantern Room/);
  story.submit('w');
  assert.match(story.submit('garden'), /1987/);
  story.submit('tune to 1987');
  assert.match(story.submit('orchard'), /The End/);
  assert.match(createStory().submit('notes'), /empty/);
});

test('help and examination expose the dial, clues and possible commands', () => {
  const story = createStory();
  assert.match(story.submit('?'), /EXAMINE RADIO/);
  assert.match(story.submit('hint'), /2017/);
  assert.match(story.submit('nonsense'), /HELP/);
  assert.match(story.submit('X radio'), /1987, 2017, 2047/);
  assert.equal(story.submit('tune 2020'), story.submit('examine the dial'));
  assert.equal(story.year, '1987');
  story.submit('e');
  assert.match(story.submit('look at the chalk'), /windows/);
  assert.match(story.submit('listen'), /2017/);
  assert.match(story.submit('i'), /empty/);
});

test('every reachable touch state has a short path to both choices', () => {
  const paths = [[]];
  const visited = new Set();
  for (const path of paths) {
    const story = play(path);
    if (story.ended) continue;
    const state = [story.year, story.location, story.submit('notes')].join('/');
    if (visited.has(state)) continue;
    visited.add(state);
    const buttons = story.suggestions;
    assert.equal(new Set(buttons).size, 3);
    assert.equal(buttons.length, 3);
    for (const button of buttons) {
      assert.ok(button.length <= 12, button);
      paths.push([...path, button]);
    }
    for (let steps = 0; steps < 12 && !story.suggestions.includes('SCHOOL'); steps++) {
      story.submit(story.suggestions[0]);
    }
    assert.deepEqual(story.suggestions, ['SCHOOL', 'GARDEN', 'NOTES'], state);
  }
  // Three years, three locations, and four possible combinations of log entries.
  assert.equal(visited.size, 36);
});
