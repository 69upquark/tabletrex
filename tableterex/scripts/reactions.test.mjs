import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { roster } from '../src/app/play/players.mjs';
import { reactions, reactionPicker, onlinePoint, roguePoint } from '../src/app/play/reactions.mjs';

test('all six characters have a bank and unique score, miss, victory and defeat lines', () => {
  assert.deepEqual(Object.keys(reactions).sort(), [...roster].sort());
  const lines = new Set();
  for (const name of roster) {
    const file = new URL('../public/rally/voices/' + name.toLowerCase() + '.mp3', import.meta.url);
    assert.ok(statSync(file).size > 10000);
    assert.equal(reactions[name].length, 6);
    for (const [emoji, line] of reactions[name]) {
      assert.ok(emoji && line);
      lines.add(line);
    }
    const pick = reactionPicker(() => 0);
    assert.deepEqual([0,0,1,1,0,1].map((winner,i)=>pick([name],winner,i >= 4,i*6000).index), [0,1,2,3,4,5]);
  }
  assert.equal(lines.size,36);
});

test('lets and quiet points stay silent, overlapping voices are suppressed and endings get priority', () => {
  const pair = ['Mira','Rex'];
  const pick = reactionPicker(() => .1);
  assert.equal(pick(pair,null,false,0),undefined);
  assert.equal(pick(pair,1,false,0).name,'Rex');
  assert.equal(pick(pair,0,false,5100),undefined);
  assert.equal(pick(pair,1,true,1200),undefined);
  assert.equal(pick(pair,0,true,3000).index,4);
  const quiet = reactionPicker(() => .97);
  assert.equal(quiet(pair,1,false,6000),undefined);
  assert.equal(quiet(pair,1,true,6000).index,5);
});

test('doubles selects one actual seat from the right team, alternating partners', () => {
  const players = ['Kai','Ezra','Mira','Vikram'];
  const pick = reactionPicker(() => 0);
  assert.deepEqual([0,0,1,1].map((team,i)=>pick(players,team,false,i*6000).name),['Kai','Mira','Ezra','Vikram']);
  const conceded = reactionPicker(() => .6)(players,0,false,0);
  assert.equal(conceded.seat % 2,1);
  assert.equal(conceded.won,false);
  assert.ok([2,3].includes(conceded.index));
});

test('online play ignores old winner fields and reserves deciding KOs for the result', () => {
  const f = {phase:'live',winner:1,score:[0,1],combat:{round:2,team:[{hp:0},{hp:70}]}};
  assert.equal(onlinePoint(f),null);
  f.phase='break';
  assert.equal(onlinePoint(f),1);
  f.score[1]++;
  assert.equal(onlinePoint(f),null);
});

test('Rogue Rally scores from the serving team perspective, respecting the final floor result', () => {
  const f = {phase:'receipt',team:1,run:{receipt:{win:false}}};
  assert.equal(roguePoint(f,true),0);
  f.run.receipt.win=true;
  assert.equal(roguePoint(f,true),1);
  f.team=0;
  f.run.result='over';
  assert.equal(roguePoint(f,false),1);
  f.phase='draw';
  assert.equal(roguePoint(f,false),null);
});
