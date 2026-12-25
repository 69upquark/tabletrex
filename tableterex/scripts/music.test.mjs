import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { createSoundtrack, defaultMusic, savedMusic } from '../src/app/play/music.mjs';

function setup(t) {
  const player = createSoundtrack(), sources = [], gains = [], requests = [];
  t.after(() => player.dispose());
  t.mock.method(globalThis, 'fetch', async (url, {signal}) => {
    requests.push({url, signal});
    return {ok: true, arrayBuffer: async () => new ArrayBuffer(1)};
  });
  const connect = node => node;
  const ctx = {
    state: 'running', currentTime: 0,
    async suspend() { this.state = 'suspended'; },
    async resume() { this.state = 'running'; },
    async decodeAudioData() { return {duration: 96}; },
    createGain() {
      const gain = {
        events: [], cancelScheduledValues() {},
        setTargetAtTime(value, time) { this.value = value; this.events.push([value, time]); },
      };
      gains.push(gain);
      return {gain, connect, disconnect() {}};
    },
    createBufferSource() {
      const source = {
        connect,
        start(time, offset) { this.offset = offset; },
        stop(time) { this.stopAt = time; },
      };
      sources.push(source);
      return source;
    },
  };
  return {player, ctx, requests, gains, sources};
}

test('music respects existing silent settings until a music preference is saved', () => {
  assert.equal(savedMusic(null, 0), 0);
  assert.equal(savedMusic(0, .55), 0);
  assert.equal(savedMusic(.09, 0), .09);
  assert.equal(savedMusic(NaN, .55), defaultMusic);
  assert.equal(savedMusic(99), defaultMusic);
});

test('both game tracks fit the mobile transfer budget', () => {
  for (const track of ['spin-cycle', 'overdrive']) {
    const file = new URL('../public/rally/music/' + track + '.mp3', import.meta.url);
    const {size} = statSync(file);
    assert.ok(size > 1_000_000 && size < 1_700_000);
  }
});

test('loads on interaction, stays on beat through pause, swaps and resumes themes', async t => {
  const {player, ctx, requests, gains, sources} = setup(t);
  player.volume(.19);
  await wait(190);
  assert.equal(requests.length, 0);
  player.unlock(ctx);
  player.unlock(ctx);
  await wait(190);
  assert.equal(requests[0].url, '/rally/music/spin-cycle.mp3');
  assert.equal(sources[0].loop, true);
  player.scene('match');
  assert.equal(gains[0].value, .19);
  player.soften(true);
  assert.ok(gains[0].value < .05);
  player.soften(false);
  player.hit(true);
  assert.deepEqual(gains[1].events, [[.43, 0], [1, .11]]);
  player.visibility(true);
  assert.equal(ctx.state, 'suspended');
  assert.equal(gains[0].value, 0);
  player.visibility(false);
  assert.equal(ctx.state, 'running');
  ctx.currentTime = 103;
  player.scene('battle');
  await wait(190);
  assert.equal(requests.length, 2);
  assert.equal(requests[1].url, '/rally/music/overdrive.mp3');
  assert.ok(sources[0].stopAt > ctx.currentTime);
  player.scene('lobby');
  await wait(190);
  assert.equal(sources[2].offset, 7);
  player.volume(0);
  assert.ok(sources[2].stopAt);
});

test('mute avoids downloads and a late decode cannot start a stale loop', async t => {
  const {player, ctx, sources, requests} = setup(t);
  let finish;
  ctx.decodeAudioData = () => new Promise(resolve => { finish = resolve; });
  player.unlock(ctx);
  await wait(190);
  assert.equal(requests.length, 0);
  player.volume(.09);
  await wait(190);
  player.volume(0);
  assert.equal(requests[0].signal.aborted, true);
  finish({duration: 96});
  await wait(0);
  assert.equal(sources.length, 0);
});
