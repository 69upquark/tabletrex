import { placement } from "./strokes.mjs";
import { targetX } from "./encounters.mjs";
import { Rally, dt, clamp, flight, rebound } from "./simulation.mjs";
import { mutationOf, restoreMutations } from "./mutations.mjs";
import { bossStage, equipped, linkBuilds, selectedShot, startMatch, tiers, frenzy } from "./momentum.mjs";
import { maxCharge, initShots, dealShot } from "./techniques.mjs";
import { fuseSlots } from "./fusion.mjs";
import {
  begin,
  enraged,
  firstClub,
  createRun,
  serving,
  land,
  launch,
  letServe,
  settle,
  contact,
  reachFor,
  rallyCharge,
  pot,
  floors,
} from "./combat.mjs";

const speed = (b) => Math.hypot(b.vx, b.vy, b.vz);
function limit(b, max) {
  const k = Math.min(1, max / speed(b));
  b.vx *= k;
  b.vy *= k;
  b.vz *= k;
  const w = Math.min(1, 440 / Math.hypot(b.spin, b.sideSpin, b.roll));
  b.spin *= w;
  b.sideSpin *= w;
  b.roll *= w;
}
export class Duel extends Rally {
  static practice(id, options) {
    const run = createRun(1729);
    run.pocket = [id];
    run.loaded = 0;
    run.team[0].hp = 70; // Leave room to see healing on the first bounce.
    const duel = new Duel(structuredClone(run), options);
    duel.practice = run;
    return duel;
  }
  constructor(run, options, checkpoint = () => {}) {
    super({
      ...options,
      mode: "match",
      limit: Infinity,
      style: floors[run.floor].name,
    });
    this.r = run;
    if(run.road) {
      run.road.charge ??= maxCharge;
      initShots(run);
      if (!run.road.match) startMatch(run);
      restoreMutations(run);
      run.combo ??= 0;
      run.perfectStreak ??= 0;
      run.road.match.hero = options.player;
      linkBuilds(run);
      this.survival = run.road.match.event === "survival";
      this.grip = equipped(run, options.player, "Grip");
      this.aurora = equipped(run, options.player, "Aurora");
    }
    // The opponent's identity sets the stroke, the district sets the pace.
    // Fade out opening assistance before the later bosses and prestige laps.
    this.intro = firstClub(run);
    this.tier = run.road?.foe.level ?? run.floor;
    this.seed = run.ai;
    this.save = checkpoint;
    this.aimX = 0;
    this.prepare(false);
  }
  prepare(persist = true) {
    const r = this.r;
    if (r.phase !== "ready") begin(r);
    if (persist) this.save(r);
    this.score = [r.point, 0];
    super.reset();
    this.serving = serving(r);
    this.phase = this.serving ? "ready" : "serve";
    this.wait = 1.22;
    this.bot.stance = this.bot.x = 0;
    this.player.x = 0;
    this.player.y = 0.21;
    this.player.z = 1.4;
    this.botTarget = null;
    this.follow = null;
    this.manual = false;
    this.armedMove = null;
    this.hitAt = -1;
    this.aimX = 0;
    this.player.face = 1;
    this.fx = null;
    this.event = null;
    this.cue = null;
    this.timedServe = false;
    this.armedAt = -1;
    this.stage = bossStage(r);
    this.swingTime = -1;
    this.player.sweep = this.angle = 0;
    this.reactions = [];
    this.react(0);
    // A burn or poison tick can end the fight before the toss.
    if (r.phase !== "ready") this.breakPoint();
  }
  react(first) {
    const r = this.r;
    for (const { i, loss } of r.events.slice(first)) {
      if (!loss) continue;
      this.reactions[i] = {
        at: this.time, damage: loss, ko: !r.team[i].hp,
        side: this.ball.x < 0 ? -1 : 1,
        live: r.phase === "live" || r.phase === "ready",
      };
    }
  }
  load(i) {
    if (this.practice || this.phase !== "serve" || i >= this.r.pocket.length) return;
    this.r.loaded = i === this.r.loaded ? -1 : i;
    this.save(this.r);
  }
  fuse(first, second) {
    if (this.phase !== "serve") return;
    const slot = fuseSlots(this.r.pocket, first, second);
    if (slot < 0) return;
    this.r.loaded = slot;
    linkBuilds(this.r);
    this.save(this.r);
  }
  cycle() {
    const w=this.r.road;
    if (!w || this.armedMove) return;
    w.selected=(w.selected+1)%4;
    if (["ready", "settled"].includes(this.r.phase)) this.save(this.r);
  }
  powerShot() {
    const w=this.r.road;
    if(!w || w.charge<maxCharge || this.phase!=="live" || this.side<0) return false;
    if (!this.armedMove) {
      this.armedMove = selectedShot(this.r, this.o.player, w.selected);
      this.armedAt = this.time;
    }
    return true;
  }
  flip() {
    if (this.phase === "break") return;
    super.flip();
    this.manual = true;
  }
  serveAim() {
    return this.aimX * 0.57;
  }
  swing(stroke = "Drive", angle = 0) {
    if (this.phase === "serve") return this.toss();
    if (this.phase === "toss" && this.r.road && this.ball.vy < 0 && this.ball.y <= .51) {
      this.timedServe = true;
      return;
    }
    if (
      this.armedMove || this.phase !== "live" ||
      this.side < 0 ||
      this.time - this.swingTime < 0.145
    )
      return;
    this.swingTime = this.time;
    this.stroke = stroke;
    this.angle = clamp(angle, -1, 1);
    if (!this.manual && Math.abs(angle) > 0.18)
      this.player.face = angle * this.o.hand > 0 ? -1 : 1;
  }
  pose() {
    const pose = super.pose();
    if (this.phase === "serve") pose.aim = this.serveAim() * 1.04;
    if (this.phase === "live") {
      pose.yaw = 17 * this.angle * pose.drive;
      pose.pitch = (this.stroke === "Push" ? 14 : this.stroke === "Loop" ? -16 : -7) * pose.drive;
    }
    return pose;
  }
  move(x, brush = null) {
    this.aimX = clamp(x, -0.97, 0.97);
    const p = this.player,
      frozen = this.r.team[0].frost > 0;
    const dx =
      (this.aimX - p.x) * (1 - Math.exp(-dt / (frozen ? 0.074 : 0.024)));
    const pace = (this.r.road?.blade === "Balsa" ? 1.12 : 1) * (this.r.tailwind ? 1.3 : 1);
    const shift = clamp(dx, -3.2 * dt, 3.2 * dt) * (frozen ? 0.75 : 1) * pace;
    p.x += shift;
    p.sweep += (shift / dt - p.sweep) * dt * 17;
    if (brush != null && Number.isFinite(brush)) {
      p.brush = (p.brush || 0) + (clamp(brush, -3, 3) - (p.brush || 0)) * dt * 17;
    } else {
      p.brush = (p.brush || 0) * Math.max(0, 1 - dt * 12);
    }
    if (
      !this.manual &&
      this.time - this.swingTime > 0.21 &&
      Math.abs(this.aimX) > 0.09
    )
      p.face = this.aimX * this.o.hand > 0 ? 1 : -1;
    const tracking =
      this.side > 0 && this.phase === "live" && this.ball.z > -0.25;
    const z =
      tracking && this.bounces === 1
        ? clamp(this.landing + 0.47, 1.02, 1.43)
        : 1.42;
    p.z += clamp(z - p.z, -dt * 3, dt * 3);
    // Assist height, leaving lateral alignment and stroke timing to the player.
    const height = tracking
      ? clamp(this.ball.y + this.ball.vy * 0.027, 0.062, 0.56)
      : 0.225;
    p.y += clamp((height - p.y) * dt * 36, -dt * 3, dt * 3);
  }
  serve() {
    const r = this.r;
    launch(r);
    if (!this.serving && this.timedServe) r.shot.perfect = true;
    super.launchServe(this.serving ? -1 : 1);
    if (this.serving) {
      this.botTime = this.time;
      const direction = this.random() - .5;
      this.ball.vx = this.intro
        ? Math.sign(direction) * (.21 + Math.abs(direction) * .2)
        : direction * (.79 + .19 * this.tier);
    }
    this.hitAt = this.time;
    this.predictAfter = 0.135 + this.random() * 0.06;
  }
  planBot() {
    const b = this.ball,
      bot = this.bot,
      r = this.r,
      n = this.tier;
    const slow = r.team[1].frost > 0;
    const tempo = r.road?.foe.tactic==="Tempo" || enraged(r);
    if (
      this.side < 0 &&
      !this.botTarget &&
      this.time - this.hitAt > this.predictAfter + (slow ? 0.05 : 0) - (tempo ? .024 : 0)
    ) {
      const projected = { ...b };
      let count = this.bounces,
        depth = -1.41;
      for (let j = 0; j < 270 && projected.z > depth; j++) {
        flight(projected);
        if (projected.y < 0.02 && projected.vy < 0) {
          if (count === 1) break;
          rebound(projected);
          if (++count === 1) depth = clamp(projected.z - 0.46, -1.41, -1.07);
        }
      }
      const error = this.survival && r.combo < 12 ? .06 :
        (r.shot.decoy ? .25 : 0) + (this.intro && this.isServe ? .185 : [.285, .237, .203, .178, .16, .149][n]) +
        Math.min(0.15, r.returns * (this.intro ? .025 : .012)) +
        Math.abs(projected.x) * 0.115 +
        Math.max(0, speed(b) - 5) * 0.025;
      this.botTarget = {
        x: projected.x + (this.random() - 0.5) * error,
        y: projected.y + (this.random() - 0.5) * error * 0.69,
        z: depth,
      };
    }
    const goal =
      this.botTarget ||
      (this.time - this.botTime > 0.17 ? { x: 0, y: 0.22, z: -1.41 } : bot);
    const pace = this.survival && r.combo < 12 ? 2.7 : [1.65, 1.94, 2.19, 2.4, 2.58, 2.72][n] * (slow ? 0.75 : 1) * (tempo ? 1.1 : r.road ? 1.035 : 1);
    const velocity = clamp((goal.x - bot.stance) * 11, -pace, pace);
    const accel = dt * 19 * (slow ? 0.75 : 1);
    this.botPace += clamp(velocity - this.botPace, -accel, accel);
    bot.stance += this.botPace * dt;
    bot.stride =
      Math.sin(this.time * 20) * Math.min(1, Math.abs(this.botPace) * 0.7);
    bot.x = clamp(
      bot.x + clamp(goal.x - bot.x, -pace * dt, pace * dt),
      Math.max(-0.98, bot.stance - 0.32),
      Math.min(0.98, bot.stance + 0.32),
    );
    bot.y = clamp(
      bot.y + clamp(goal.y - bot.y, -2.4 * dt, 2.4 * dt),
      0.06,
      0.58,
    );
    bot.z += clamp(goal.z - bot.z, -dt * 2, dt * 2);
    bot.prep = this.botTarget
      ? clamp(1 - (b.z - bot.z) / Math.max(0.1, -b.vz * 0.32), 0, 1)
      : 0;
    if (this.botTarget) bot.backhand = r.team[1].BH !== "Standard";
  }
  face(i) {
    return i
      ? this.bot.backhand
        ? "BH"
        : "FH"
      : this.player.face > 0
        ? "FH"
        : "BH";
  }
  rubber(i) {
    return this.r.team[i][this.face(i)];
  }
  strike(i, offset) {
    const b = this.ball,
      r = this.r,
      n = r.floor,
      level = this.tier,
      dir = i ? 1 : -1,
      incoming = speed(b),
      face = this.face(i);
    const timing = Math.abs(this.time - this.swingTime - 0.065);
    let stroke = timing <= 0.085 ? this.stroke : "Block";
    let aim, curve;
    const free = !i && r.combo === 12;
    const tech = !i && (this.armedMove || (free && selectedShot(r, this.o.player, r.road.selected)));
    if (tech) {
      stroke=tech.type;
      // Commit to the chosen side on contact. Centre aim goes away from the rival.
      const side=Math.abs(this.aimX)>.08?Math.sign(this.aimX):this.bot.x>0?-1:1;
      aim = side * tech.aim;
      if(this.time-this.swingTime>.15) this.swingTime=this.time;
      this.armedMove=null;
    } else if (i) {
      const rage = floors[n].name === "Rex" && r.team[1].hp < 125;
      const wide = this.random() < (rage ? .8 : enraged(r) ? .66 :
        r.road?.foe.tactic==="Pressure" ? .49 : r.road ? .26 : .21);
      aim =
        (this.random() < 0.5 ? -1 : 1) *
        (wide ? 0.34 + level * 0.056 : this.random() * (0.32 + level * 0.065));
      stroke = [
        "Block",
        "Smash",
        incoming >= 6 ? "Block" : r.returns % 4 === 0 ? "Push" : "Loop",
        "Push",
        "Drive",
        r.shot.tag ? "Block" : "Drive",
      ][n];
      // Defend a strong side by changing pace after the opening exchange.
      // Higher tiers switch sooner, and use the player's actual court position.
      if (r.road && r.returns >= (this.intro ? 5 : 2) && this.random() < .12 + .045*level + (enraged(r) ? .14 : 0)) {
        aim = (this.player.x > 0 ? -1 : 1) * (.32 + .05*level);
        stroke = stroke==="Drive" || stroke==="Smash" ? "Loop" : "Drive";
      }
      if (this.stage === 3) {
        aim = (this.player.x > 0 ? -1 : 1) * (.4 + .04 * level);
        if (n === 5) stroke = "Smash";
      }
      // Give every rival a chance to use its roll without changing its aim accuracy.
      const mutation = mutationOf(r, 1);
      if (mutation === "Vampire Bat" && (incoming >= 6 || r.returns < 2)) stroke = "Block";
      if (mutation === "Meteor Strike" && incoming < 6) stroke = "Smash";
      if (mutation === "Deadeye" && wide) aim = Math.sign(aim) * .53;
      if (this.survival && r.combo < 12) {
        aim = Math.sign(aim) * (.16 + .012 * r.combo);
        stroke = "Block";
      }
      // Teach small lateral adjustments before asking for full corner defence.
      if (this.intro && r.returns < 2) aim = Math.sign(aim) * (.14 + Math.abs(aim) * .39);
    } else {
      // If the player swept the mouse without clicking, follow left/right & up/down motion.
      const liveBrush = this.player.brush || 0;
      const liveSweep = this.player.sweep || 0;
      if (stroke === "Block") {
        if (liveBrush < -0.45) stroke = "Push";
        else if (liveBrush > 1.35) stroke = "Smash";
        else if (liveBrush > 0.45) stroke = "Loop";
        else if (Math.abs(liveSweep) > 0.48) stroke = "Drive";
      }
      const attacking = stroke !== "Block";
      const sweepAngle = clamp(Math.sign(liveSweep) * Math.max(0, Math.abs(liveSweep) - 0.28) / 1.45, -1, 1);
      ({ aim, curve } = placement(b.x, offset, this.player.sweep, attacking ? (timing <= 0.085 && Math.abs(this.angle) > 0.05 ? this.angle : sweepAngle) : 0, 1, attacking));
    }
    const smash = stroke === "Smash",
      push = stroke === "Push",
      loop = stroke === "Loop";
    let pace = tech ? tech.pace : smash
      ? 8.27
      : push
        ? n === 3 && i
          ? 4.45
          : 3.92
        : loop
          ? 6.25
          : stroke === "Drive"
            ? i
              ? 7.83
              : 7
            : 4.72 + incoming * 0.103;
    if (i && r.road && !r.lap) {
      const ceiling = this.intro ? 5.35 + .15 * Math.min(3, r.returns)
        : [6.05, 6.65, 7.3, 7.9, 8.27, 8.27][level];
      pace = Math.min(pace, ceiling);
    }
    const depth = tech ? tech.depth : push ? (i && n === 3 ? 2.37 : 1.96) : smash ? 2.48 : 2.29;
    const t = (depth + Math.abs(b.z) - 1.36) / pace;
    b.vx = (aim - b.x) / t;
    b.vz = dir * pace;
    b.spin =
      dir *
      (push ? -89 : loop ? 183 : smash ? 135 : stroke === "Block" ? 24 : 86);
    const spinBoost = !i && (loop || push) ? 1 + (r.road?.spin || 0) * .15 : 1;
    b.sideSpin = (curve ?? aim * (tech?.curve ?? 52)) * spinBoost;
    b.roll = 0;
    // Nominal ballistic launch. Off-centre contacts, spin, drag and the net
    // still determine the landing, including long balls and failed smashes.
    b.vy =
      (0.02 - b.y) / t +
      (5.6 + 0.00134 * b.spin * dir * pace) * t +
      Math.abs(offset) * 0.56;
    limit(b, 9);
    const tag = r.shot.tag;
    const first = r.events.length;
    const centred = Math.abs(offset) <= .032;
    const precise = tech ? Math.abs(this.time - this.armedAt - .085) <= .045
      : stroke === "Block" ? Math.abs(offset) <= .018 && Math.abs(this.player.x - this.aimX) < .025
      : timing <= .032;
    const perfect = i
      ? mutationOf(r, 1) === "Vampire Bat" && stroke === "Block" && Math.abs(offset) <= .018
      : !!r.road && centred && precise;
    contact(r, i, face, stroke, incoming, speed(b), b, perfect);
    if (!i && r.road?.match.builds.includes("Trickster")) r.shot.decoy = true;
    this.react(first);
    if(tech && r.phase==="live") {
      r.shot.tech = tech;
      r.shot.drawn = tech.slot === r.road.dealt;
      if (!free) r.road.charge = 0;
      dealShot(r);
    }
    this.sound?.(tech?"power":"hit",speed(b),b.x,i);
    this.fx = { ...b, t: this.time, tag:tech?.color||tag, slot:tech?.slot, kind: "hit", mirror: r.shot.reflect };
    if (r.phase !== "live") return this.breakPoint();
    if (i) this.botTime = this.time;
    else this.manual = false;
    this.cue = {
      text: tech ? tech.name : stroke + (r.shot.reflect ? " · Mirror" : ""),
      until: this.time + 0.39,
    };
    this.bot.service = false;
    this.bot.prep = 0;
    this.botTarget = null;
    this.hitAt = this.time;
    this.predictAfter =
      [0.225, 0.196, 0.175, 0.158, 0.147, 0.139][level] + this.random() * 0.05;
    this.side = dir;
    this.bounces = 0;
    this.netTouch = false;
    this.isServe = false;
  }
  endPoint(cause) {
    const legal = this.bounces === 1,
      i = this.r.shot.i;
    const reason =
      legal && cause === "Miss"
        ? i
          ? "Miss"
          : this.isServe
            ? "Ace"
            : "Winner"
        : cause;
    this.mark(cause === "Net" ? "net" : legal ? "miss" : "out");
    const first = this.r.events.length;
    settle(this.r, legal ? i : 1 - i, reason, this.isServe && !legal);
    this.react(first);
    this.breakPoint();
  }
  breakPoint() {
    this.armedMove = null;
    this.finishPose = this.pose();
    this.breakAt = this.time;
    this.phase = "break";
    this.wait = this.r.phase === "ready" ? 0.95 : 1.5;
    this.event = this.r.result;
    if (this.event?.winner === 0) this.event.earned = rallyCharge(this.r, this.r.pocket);
    this.r.ai = this.seed;
    this.save(this.r);
  }
  step() {
    this.time += dt;
    this.turn += clamp(this.player.face - this.turn, -dt * 16, dt * 16);
    const b = this.ball,
      r = this.r;
    if (this.phase === "done" || this.phase === "serve") return;
    if (this.phase === "break") {
      if (b.y > -0.74) flight(b);
      this.bot.prep *= 0.94;
      this.bot.stride *= 0.95;
      if ((this.wait -= dt) <= 0) {
        if (this.practice) {
          const next = structuredClone(this.practice);
          next.id = r.id;
          this.r = next;
          this.seed = next.ai;
          this.prepare(false);
          return;
        }
        if (["ready", "settled"].includes(r.phase)) this.prepare();
        else this.phase = "done";
      }
      return;
    }
    if (this.phase === "ready") {
      this.bot.service = true;
      this.wait -= dt;
      this.bot.prep = clamp(1 - this.wait / 0.38, 0, 1);
      const u = clamp(this.wait / 0.46, 0, 1);
      b.y = 0.29 + 0.96 * u * (1 - u);
      if (this.wait <= 0) this.serve();
      return;
    }
    if (this.phase === "toss") {
      flight(b);
      if (b.vy < 0 && b.y <= 0.29) this.serve();
      return;
    }
    if ((this.armedMove || r.combo === 12) && this.side>0 && this.bounces===1 &&
      this.time-this.swingTime>.29 && this.player.z-b.z < b.vz*.072) {
      this.swingTime=this.time;
    }
    const i = +(this.side < 0),
      old = { ...b },
      p = i ? this.bot : this.pose();
    const before = this.follow || { ...p };
    this.planBot();
    this.follow = { ...p };
    flight(b);
    const at = (f) => ({
      x: old.x + (b.x - old.x) * f,
      y: old.y + (b.y - old.y) * f,
      z: old.z + (b.z - old.z) * f,
    });
    if (old.z * b.z <= 0 && old.z !== b.z) {
      const q = at(old.z / (old.z - b.z));
      if (Math.abs(q.x) < 0.915 && q.y <= 0.1725) {
        this.sound?.("net",speed(b),b.x);
        if (q.y <= 0.158) {
          b.vz *= -0.12;
          return this.endPoint("Net");
        }
        b.y = 0.174;
        b.vy = Math.abs(b.vy) * 0.44;
        b.vz *= 0.65;
        this.netTouch = true;
      }
    }
    if (b.y <= 0.02 && b.vy < 0) {
      const q = at(clamp((old.y - 0.02) / (old.y - b.y), 0, 1));
      if (Math.abs(q.x) > 0.7625 || Math.abs(q.z) > 1.37)
        return this.endPoint(this.bounces === 1 ? "Miss" : "Out");
      this.sound?.("bounce",Math.abs(b.vy),b.x,b.z<0);
      if (this.bounces === 1) return this.endPoint("Double bounce");
      if (q.z * this.side * (this.bounces < 0 ? -1 : 1) <= 0)
        return this.endPoint("Wrong half");
      rebound(b);
      this.mark("bounce");
      if (++this.bounces === 1) {
        if (this.netTouch && this.isServe) {
          letServe(r);
          return this.breakPoint();
        }
        this.landing = q.z;
        if (i === 0 && r.road) r.shot.batX = this.player.x;
        land(r, b);
        const tint=r.shot.flare || r.shot.tech?.color || r.shot.tag;
        if (tint) this.fx = { ...q, t: this.time, tag:tint, slot:r.shot.tech?.slot, kind: "bounce" };
        const milestone = !r.shot.i && !r.shot.serve && tiers.find(([at]) => r.combo === at);
        if (r.shot.roomCue) {
          this.sound?.("perfect");
          this.cue = { text: r.shot.roomCue, until: this.time + .8 };
        } else if (milestone) {
          this.sound?.("crowd", 6 + frenzy(r.combo));
          this.cue = { text: milestone[1] + " · " + milestone[3], until: this.time + .75 };
        } else if (!r.shot.i && r.shot.perfect) {
          this.sound?.("perfect");
          const prize = r.shot.serve ? "+6 shield" : r.shot.smash ? "+12 damage" : r.shot.reflect ? "Reflected" :
            r.perfectStreak > 1 ? "+1 charge" : r.shot.stroke;
          this.cue = { text: "Perfect · " + prize, until: this.time + .6 };
        } else if (r.shot.tech) {
          this.cue = { text: r.shot.tech.stat + (r.shot.drawn ? " · +1 bar" : ""), until: this.time + .65 };
        } else if (!this.isServe && r.returns <= 9 && r.returns % 3 === 0)
          this.cue = { text: "Momentum +" + (pot(r) - pot({ ...r, returns: r.returns - 1 })), until: this.time + 0.55 };
      }
    }
    limit(b, r.shot.legal && r.shot.tag ? 11 : 9);
    const d0 = (old.z - before.z) * this.side + 0.027,
      d1 = (b.z - p.z) * this.side + 0.027;
    if (this.bounces === 1 && d0 <= 0 && d1 > 0) {
      const t = d0 / (d0 - d1),
        q = at(t);
      const dx = q.x - before.x - (p.x - before.x) * t,
        dy = q.y - before.y - (p.y - before.y) * t;
      const assist = !i && r.road && !r.lap ? (this.intro ? .021 : Math.max(0, 3 - this.tier) * .004) : 0;
      const reach = reachFor(r, i, this.rubber(i), .102 + assist + (!i && this.grip ? .008 : 0));
      if (Math.hypot(dx, dy) <= reach) {
        this.follow = null;
        return this.strike(i, dx);
      }
    }
    if (d1 > 0.19 || Math.abs(b.x) > 1.45)
      this.endPoint(this.bounces === 1 ? "Miss" : "Out");
  }
  visual() {
    const r = this.r;
    return {
      tag: this.phase === "live" ? r.shot.tag : null,
      flare: this.phase === "live" ? r.shot.flare : null,
      decoy: this.phase === "live" && r.shot.decoy,
      targetX: targetX(r), returns: r.returns, gold: r.road?.match.gold,
      stage: this.stage, aurora: this.aurora,
      heat: this.phase === "live" && !r.shot.i ? tiers[frenzy(r.combo)-1]?.[2] : null,
      tech: this.phase === "live" ? r.shot.tech : null,
      armed: ["serve","toss"].includes(this.phase) ? r.pocket[r.loaded] : null,
      winding: this.armedMove?.color,
      age: this.time - this.hitAt,
      fx: this.fx,
      team: r.team,
      smash: r.floor === 1 && this.bot.prep > 0.28 && !r.used[1],
      shatter: this.event?.reason === "Shatter" ? this.time - this.breakAt : 2,
    };
  }
}
