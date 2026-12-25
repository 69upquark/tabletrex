import { roster } from './players.mjs';

// MP3 slots in order: two scores, two misses, match win, match loss.
export const slotSeconds = 2.2;
export const reactions = {
  Kai: [
    ["🎯", "Right on the line!"],
    ["⚡", "Too quick!"],
    ["😣", "I had that!"],
    ["👏", "Nice angle."],
    ["🏆", "Game's mine!"],
    ["🤝", "You got me."],
  ],
  Mira: [
    ["✨", "Ooh, that's clean!"],
    ["🔥", "Still got it!"],
    ["😲", "Seriously?"],
    ["👏", "Okay, nice shot!"],
    ["🥳", "That's how we do it!"],
    ["😏", "Rematch?"],
  ],
  Yuna: [
    ["😌", "Just as planned."],
    ["❄️", "Found the gap."],
    ["😓", "A little late."],
    ["🎯", "Sharp shot."],
    ["🏅", "Flawless finish."],
    ["🤝", "Well played."],
  ],
  Ezra: [
    ["😉", "Caught you looking!"],
    ["😎", "Too smooth!"],
    ["😩", "Oh, come on!"],
    ["👀", "I see you!"],
    ["🙌", "That's a wrap!"],
    ["🫡", "Respect."],
  ],
  Vikram: [
    ["👌", "Patience pays."],
    ["📚", "Textbook!"],
    ["😅", "Ah, my knees!"],
    ["👏", "Clever spin."],
    ["💪", "Old school wins!"],
    ["🤝", "You earned it."],
  ],
  Rex: [
    ["🦖", "Dino smash!"],
    ["💥", "Boom!"],
    ["😭", "My tiny arms!"],
    ["🤕", "Ouch!"],
    ["👑", "King of the court!"],
    ["☄️", "I'm extinct!"],
  ],
};

// Keep presentation randomness separate from the simulation and saved run seed.
// Seat parity determines the team in both singles and doubles.
export function reactionPicker(random = Math.random) {
  let lastAt = -Infinity, lastSeat = -1;
  const previous = new Map();
  return (players, winner, final, now) => {
    if (winner !== 0 && winner !== 1) return;
    const elapsed = now - lastAt;
    if (elapsed < slotSeconds * 1000 || (!final && (elapsed < 5200 || random() >= .68))) return;
    const seats = players.map((name, seat) => ({ name, seat })).filter(p => roster.includes(p.name));
    if (!seats.length) return;
    const preferred = random() < (final ? .7 : .55) ? winner : 1 - winner;
    let pool = seats.filter(p => p.seat % 2 === preferred);
    if (!pool.length) pool = seats;
    if (pool.length > 1) pool = pool.filter(p => p.seat !== lastSeat);
    const { name, seat } = pool[Math.floor(random() * pool.length)];
    const won = seat % 2 === winner;
    let index = final ? (won ? 4 : 5) : (won ? 0 : 2) + Math.floor(random() * 2);
    if (!final && index === previous.get(name)) index ^= 1;
    previous.set(name, index);
    lastAt = now;
    lastSeat = seat;
    const [emoji, line] = reactions[name][index];
    return { name, seat, won, index, emoji, line };
  };
}

export function onlinePoint(frame) {
  if (frame.phase !== 'break') return null;
  const c = frame.combat;
  // The room result supplies the final reaction for a deciding KO.
  if (c && c.team.some(p => !p.hp) && (c.round === 3 || frame.score.includes(2))) return null;
  return frame.winner;
}

export function roguePoint(frame, online) {
  const r = frame.run;
  if (frame.phase !== 'receipt' || !r.receipt) return null;
  if (!online && r.result) return ['clear', 'won'].includes(r.result) ? 0 : 1;
  return r.receipt.win ? frame.team : 1 - frame.team;
}
