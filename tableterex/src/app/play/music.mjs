// One music voice per game page, independent of court SFX and network state.
// Decoded audio is retained only for the current theme, including between rallies.
export const musicLevels = [0, .09, .19, .34];
export const defaultMusic = musicLevels[2];
export function savedMusic(value, sfx) {
  return musicLevels.includes(value) ? value : sfx === 0 ? 0 : defaultMusic;
}

export function createSoundtrack() {
  let ctx, bus, duck, voice, pending, timer;
  let intensity = 0, volume = 0, hidden = false, scene = 'lobby', quiet = false;
  const offsets = new Map();
  const theme = () => scene === 'battle' ? 'overdrive' : 'spin-cycle';

  function retire(old) {
    if (!old) return;
    const now = ctx.currentTime;
    offsets.set(old.track, (now - old.started) % old.source.buffer.duration);
    old.fade.gain.setTargetAtTime(0, now, .085);
    old.source.stop(now + .55);
  }

  async function load(track) {
    const request = new AbortController();
    pending = { request, track };
    try {
      const response = await fetch('/rally/music/' + track + '.mp3', {
        signal: request.signal, priority: 'low', cache: 'force-cache',
      });
      if (!response.ok) return;
      const data = await response.arrayBuffer();
      if (pending?.request !== request) return;
      const buffer = await ctx.decodeAudioData(data);
      // A route switch can happen while the browser decodes a whole track.
      if (pending?.request !== request) return;
      const now = ctx.currentTime;
      const source = ctx.createBufferSource();
      const fade = ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      fade.gain.value = 0;
      source.connect(fade).connect(bus);
      const offset = offsets.get(track) || 0;
      source.start(now, offset);
      fade.gain.setTargetAtTime(1, now, .16);
      retire(voice);
      voice = { track, source, fade, started: now - offset };
    } catch {
      // Offline, cancelled loads and unavailable codecs never block gameplay.
    } finally {
      if (pending?.request === request) pending = null;
    }
  }

  function sync() {
    clearTimeout(timer);
    if (!ctx) return;
    const level = hidden ? 0 : volume * (quiet ? .22 : scene === 'lobby' ? .78 : 1 + .065 * intensity);
    bus.gain.setTargetAtTime(level, ctx.currentTime, hidden ? .008 : .08);
    if (!level || pending?.track !== theme()) {
      pending?.request.abort();
      pending = null;
    }
    if (!volume && voice) {
      retire(voice);
      voice = null;
    }
    if (!level || voice?.track === theme() || pending) return;
    // Let navigation settle before downloading, especially on a first tap.
    timer = setTimeout(() => load(theme()), 160);
  }

  return {
    unlock(context) {
      if (!context || ctx) return;
      ctx = context;
      bus = ctx.createGain();
      duck = ctx.createGain();
      bus.gain.value = 0;
      bus.connect(duck).connect(ctx.destination);
      sync();
    },
    volume(value) {
      volume = value;
      sync();
    },
    scene(next, subdued = false) {
      scene = next;
      quiet = subdued;
      sync();
    },
    visibility(isHidden) {
      hidden = isHidden;
      if (hidden) ctx?.suspend().catch(() => {});
      else if (ctx?.state === 'suspended') ctx.resume().catch(() => {});
      sync();
    },
    intensity(value) {
      if (intensity === value) return;
      intensity = value;
      sync();
    },
    soften(value) {
      quiet = value;
      sync();
    },
    hit(power) {
      if (!voice || !volume || hidden) return;
      const now = ctx.currentTime;
      const gain = duck.gain;
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(power ? .43 : .72, now, .006);
      gain.setTargetAtTime(1, now + (power ? .11 : .045), .075);
    },
    dispose() {
      clearTimeout(timer);
      pending?.request.abort();
      retire(voice);
      bus?.disconnect();
      duck?.disconnect();
      offsets.clear();
      ctx = bus = duck = voice = pending = null;
      scene = 'lobby';
      intensity = volume = 0;
      quiet = hidden = false;
    },
  };
}
export const music = createSoundtrack();
