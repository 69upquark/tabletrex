// Evaluate in simulation time so pause, slow motion and seeking are deterministic.
export function ease(t) {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}

export function pointReactions(winner, at) {
  if (winner == null) return;
  const reactions = [];
  reactions[1 - winner] = { at, loss: true };
  reactions[winner] = { at, win: true };
  return reactions;
}

const neutral = { recoil: 0, sag: 0, lift: 0, side: 0, live: false };
export function reactionPose(event, time) {
  if (!event || time < event.at) return neutral;
  const t = time - event.at;
  const pulse = (delay, peak, end) =>
    ease((t - delay) / (peak - delay)) * (1 - ease((t - peak) / (end - peak)));
  if (event.win) return { ...neutral, lift: pulse(.09, .34, .87) };
  if (event.loss) return { ...neutral, sag: .48 * pulse(.04, .31, .92) };
  const strength = Math.min(1.25, .32 + event.damage / 36);
  return {
    recoil: strength * pulse(0, .093, .34),
    sag: event.ko ? 1.32 * ease((t - .135) / .47) : strength * pulse(.105, .31, .82),
    lift: 0,
    side: event.side,
    live: event.live,
  };
}
