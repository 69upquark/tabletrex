import { music } from "./music.mjs";

// Short percussive impulses, rendered once. No downloads or audio work in the physics loop.
const profiles = {
  perfect: [.175, .12, [[1120, .42, .048], [2255, .18, .065], [3430, .16, .042]]],
  crowd: [.88, 0, []],
  hit: [
    0.077,
    0.27,
    [
      [650, 0.52, 0.016],
      [1370, 0.39, 0.013],
      [2760, 0.24, 0.008],
      [3920, 0.13, 0.005],
    ],
  ],
  bounce: [
    0.066,
    0.12,
    [
      [920, 0.42, 0.012],
      [1890, 0.49, 0.013],
      [3470, 0.28, 0.008],
    ],
  ],
  power: [
    0.132,
    0.36,
    [
      [330, 0.52, 0.029],
      [815, 0.54, 0.022],
      [1610, 0.41, 0.015],
      [3150, 0.25, 0.01],
    ],
  ],
  net: [
    0.047,
    0.46,
    [
      [245, 0.17, 0.01],
      [1590, 0.08, 0.005],
    ],
  ],
  flip: [0.066, 0.34, [[480, 0.08, 0.01]]],
};
let ctx, buffers;
export function impulse(kind, rate) {
  const [length, noise, partials] = profiles[kind];
  const wave = new Float32Array(Math.ceil(rate * length));
  let mid = 0, bass = 0;
  let seed = 27,
    previous = 0;
  for (let j = 0; j < wave.length; j++) {
    const t = j / rate;
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const sample = seed / 2147483648 - 1;
    if (kind === "crowd") {
      // Filtered applause with a soft swell and staggered claps.
      mid += .21 * (sample - mid);
      bass += .043 * (mid - bass);
      const clap = Math.pow(Math.abs(Math.sin(t * 79) * Math.cos(t * 103)), 4);
      wave[j] = (.44 * (mid - bass) + .17 * clap * sample) * Math.sin(Math.PI * t / length) ** 2;
      continue;
    }
    const slip = kind === "flip";
    const hiss = slip ? 0.8 * previous + 0.2 * sample : sample - 0.7 * previous;
    previous = slip ? hiss : sample;
    let y = noise * hiss * Math.exp(-t / (slip ? 0.018 : kind === "net" ? 0.009 : 0.003));
    for (const [frequency, level, decay] of partials)
      y += level * Math.sin(2 * Math.PI * frequency * t) * Math.exp(-t / decay);
    wave[j] = 0.65 * y * Math.min(1, t / (slip ? 0.012 : 0.00035)) * Math.min(1, (length - t) * 300);
  }
  return wave;
}
export function enableSound() {
  try {
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      ctx = new Audio({ latencyHint: "interactive" });
      buffers = {};
      for (const name of Object.keys(profiles)) {
        const data = impulse(name, ctx.sampleRate);
        const buf = ctx.createBuffer(1, data.length, ctx.sampleRate);
        buf.getChannelData(0).set(data);
        buffers[name] = buf;
      }
    }
    music.unlock(ctx);
    if (ctx.state === "suspended" || ctx.state === "interrupted") ctx.resume().catch(() => {});
  } catch {
    /* A browser may deny autoplay. Keep the court playable. */
  }
}
export function courtSound(volume = 0.55) {
  return (kind, speed = 5, x = 0, far = false) => {
    if (!volume || ctx?.state !== "running" || !buffers?.[kind] || document.hidden) return;
    if (kind === "hit" || kind === "power") music.hit(kind === "power");
    const src = ctx.createBufferSource(),
      gain = ctx.createGain();
    const energy = Math.max(0.42, Math.min(1, speed / (kind === "bounce" ? 2.8 : 8)));
    src.buffer = buffers[kind];
    src.playbackRate.value = 0.88 + energy * 0.16 + Math.random() * 0.055;
    const level = kind === "bounce" ? 0.32 : kind === "flip" ? 0.22 : 0.52;
    gain.gain.value = volume * level * energy * (far ? 0.72 : 1);
    src.connect(gain);
    if (ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner();
      pan.pan.value = Math.max(-0.48, Math.min(0.48, x * 0.53));
      gain.connect(pan).connect(ctx.destination);
    } else gain.connect(ctx.destination);
    src.start();
  };
}

// Online rooms already send contact counts and ball positions. Detect one
// descending-to-rising transition per table bounce without extra messages.
export function frameSound(volume, team) {
  const play = courtSound(volume);
  let last,
    falling = false,
    low = Infinity;
  const dir = team ? -1 : 1;
  return (frame) => {
    if (!frame || frame === last) return;
    const old = last;
    last = frame;
    if (frame.phase !== "live" || !old || frame.t < old.t) {
      falling = false;
      low = Infinity;
      return;
    }
    const [x, y, z] = frame.ball;
    if (frame.hits > old.hits || old.phase === "toss") {
      play("hit", frame.hits === 1 ? 5 : 7, x * dir, z * dir < 0);
      falling = false;
      low = Infinity;
    } else if (y < old.ball[1]) {
      falling = true;
      low = y;
    } else if (falling && y > old.ball[1]) {
      if (low < 0.15 && Math.abs(z) < 1.55) play("bounce", 2, x * dir, z * dir < 0);
      falling = false;
    }
  };
}

// Reuse the context unlocked by the lobby. One compressed bank per active player.
const voices = new Map();
export function voiceBank(name) {
  if (!ctx) return;
  if (!voices.has(name)) {
    const audio = ctx;
    const pending = fetch('/rally/voices/' + name.toLowerCase() + '.mp3', { priority: 'low' })
      .then(response => {
        if (!response.ok) throw new Error('Voice unavailable');
        return response.arrayBuffer();
      })
      .then(bytes => audio.decodeAudioData(bytes))
      .catch(() => { voices.delete(name); });
    voices.set(name, pending);
  }
  return voices.get(name);
}

export function speak(buffer, offset, length, volume) {
  if (!buffer || ctx?.state !== 'running' || document.hidden || !volume) return;
  const source = ctx.createBufferSource(), gain = ctx.createGain();
  source.buffer = buffer;
  gain.gain.value = volume * .88;
  source.connect(gain).connect(ctx.destination);
  source.start(0, offset, length);
  return () => source.stop();
}
