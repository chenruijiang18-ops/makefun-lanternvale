// Lanternvale main: state, input, movement, quest chain, shot staging.
import { createWorld, isBlocked, WORLD_W, WORLD_H } from './world.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 7;
const shot = params.get('shot');
const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const audio = createAudio();

let state;
function freshState() {
  const world = createWorld(seed);
  const mira = world.npcs[0];
  return {
    world,
    player: { x: world.spawn.x, y: world.spawn.y, angle: -Math.PI / 2, moving: false, inVehicle: false, stamina: 1 },
    camera: { x: 0, y: 0 },
    screen: 'title',
    quest: { stage: 0, objective: 'Talk to Elder Mira in Lantern Town', target: { x: mira.x, y: mira.y, label: 'Elder Mira' } },
    shards: 0,
    totalShards: world.collectibles.length,
    elapsed: 0,
    dayT: 0.32,
    dialogue: null,
    dialogueT: 0,
    toast: null,
    toastT: 0,
    particles: [],
    clouds: Array.from({ length: 14 }, (_, i) => ({
      x: (i * 613) % WORLD_W, y: (i * 389) % WORLD_H, s: 0.8 + (i % 5) * 0.22,
    })),
    muted: false,
    npcLine: {},
  };
}
state = freshState();

const keys = new Set();
let bumpT = 0;
function toast(text, secs = 3.2) { state.toast = text; state.toastT = secs; }
function burst(x, y, color, n = 18) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 130;
    state.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 50,
      life: 0.7 + Math.random() * 0.6, color, r: 2.5 + Math.random() * 3,
    });
  }
}
function setQuest(stage, objective, target) {
  state.quest = { stage, objective, target };
  toast('Quest updated: ' + objective);
  audio.play('quest');
  burst(state.player.x, state.player.y - 20, '#f2b84b', 22);
}
function nearestShard() {
  let best = null, bd = Infinity;
  for (const s of state.world.collectibles) {
    if (s.taken) continue;
    const d = Math.hypot(s.x - state.player.x, s.y - state.player.y);
    if (d < bd) { bd = d; best = s; }
  }
  return best ? { x: best.x, y: best.y, label: 'Lantern shard' } : null;
}
function talkTo(npc) {
  const idx = state.npcLine[npc.name] || 0;
  state.npcLine[npc.name] = idx + 1;
  state.dialogue = { name: npc.name, text: npc.lines[idx % npc.lines.length] };
  state.dialogueT = 5;
  audio.play('talk');
  const q = state.quest;
  if (npc.name === 'Elder Mira' && q.stage === 0) {
    state.dialogue.text = npc.lines[1];
    setQuest(1, 'Collect 5 lantern shards across the vale', nearestShard());
  } else if (npc.name === 'Shrine Keeper Sora' && q.stage === 2) {
    state.dialogue.text = npc.lines[1];
    setQuest(3, 'Collect 8 more shards (13 total)', nearestShard());
  } else if (npc.name === 'Elder Mira' && q.stage === 4) {
    state.screen = 'win';
    state.dialogue = null;
    audio.play('win');
    burst(state.player.x, state.player.y - 30, '#ffd882', 60);
    burst(state.player.x - 80, state.player.y - 60, '#f2b84b', 40);
    burst(state.player.x + 80, state.player.y - 60, '#fff3cf', 40);
  }
}
function interact() {
  const p = state.player;
  if (state.dialogue) { state.dialogue = null; return; }
  let best = null, bd = 96;
  for (const n of state.world.npcs) {
    const d = Math.hypot(n.x - p.x, n.y - p.y);
    if (d < bd) { bd = d; best = n; }
  }
  if (best && !p.inVehicle) { talkTo(best); return; }
  const v = state.world.vehicle;
  if (p.inVehicle) {
    p.inVehicle = false;
    p.x = v.x + Math.cos(v.angle + Math.PI / 2) * 52;
    p.y = v.y + Math.sin(v.angle + Math.PI / 2) * 52;
    if (isBlocked(state.world, p.x, p.y, 16)) { p.x = v.x - 52; p.y = v.y; }
    v.speed = 0;
    toast('You hop off the lantern cart');
    audio.play('bump');
  } else if (Math.hypot(v.x - p.x, v.y - p.y) < 92) {
    p.inVehicle = true;
    p.x = v.x; p.y = v.y;
    toast('Riding the lantern cart — E to hop off');
    audio.play('start');
  }
}
function startGame() {
  if (state.screen !== 'title') return;
  state.screen = 'play';
  audio.resume();
  audio.play('start');
  toast('Find Elder Mira by the plaza lanterns');
}
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  keys.add(k);
  audio.resume();
  if (k === 'enter') startGame();
  else if (k === 'e' && state.screen === 'play') interact();
  else if (k === 'm' && (state.screen === 'play' || state.screen === 'map'))
    state.screen = state.screen === 'map' ? 'play' : 'map';
  else if (k === 'p' && (state.screen === 'play' || state.screen === 'pause'))
    state.screen = state.screen === 'pause' ? 'play' : 'pause';
  else if (k === 'escape') {
    if (state.screen === 'map' || state.screen === 'pause') state.screen = 'play';
    else if (state.screen === 'play') state.screen = 'pause';
  } else if (k === 'n') {
    state.muted = audio.toggleMute();
    toast(state.muted ? 'Sound off' : 'Sound on', 1.6);
  } else if (k === 'r' && state.screen === 'win') {
    state = freshState();
    state.screen = 'play';
    snapCamera();
    toast('A new dusk falls on Lanternvale');
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown', () => { audio.resume(); startGame(); });

function moveAxis(dx, dy, r) {
  const p = state.player;
  let hit = false;
  if (dx && !isBlocked(state.world, p.x + dx, p.y, r)) p.x += dx; else if (dx) hit = true;
  if (dy && !isBlocked(state.world, p.x, p.y + dy, r)) p.y += dy; else if (dy) hit = true;
  return hit;
}
function snapCamera() {
  const { W, H } = renderer.size;
  state.camera.x = Math.min(Math.max(state.player.x - W / 2, 0), Math.max(0, WORLD_W - W));
  state.camera.y = Math.min(Math.max(state.player.y - H / 2, 0), Math.max(0, WORLD_H - H));
}
function update(dt) {
  const p = state.player, v = state.world.vehicle;
  state.elapsed += dt;
  state.dayT = (state.dayT + dt / 300) % 1;
  for (const cl of state.clouds) {
    cl.x += dt * 14;
    if (cl.x > WORLD_W + 320) cl.x = -320;
  }
  state.particles = state.particles.filter((pt) => {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vy += 130 * dt; pt.life -= dt;
    return pt.life > 0;
  });
  if (state.toastT > 0 && (state.toastT -= dt) <= 0) state.toast = null;
  if (state.dialogueT > 0 && (state.dialogueT -= dt) <= 0) state.dialogue = null;
  bumpT = Math.max(0, bumpT - dt);

  let mx = 0, my = 0;
  if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
  if (keys.has('d') || keys.has('arrowright')) mx += 1;
  if (keys.has('w') || keys.has('arrowup')) my -= 1;
  if (keys.has('s') || keys.has('arrowdown')) my += 1;
  const len = Math.hypot(mx, my);
  p.moving = len > 0;
  if (len > 0) { mx /= len; my /= len; p.angle = Math.atan2(my, mx); }
  const sprint = (keys.has('shift')) && !p.inVehicle && p.stamina > 0.02;
  if (sprint && p.moving) p.stamina = Math.max(0, p.stamina - dt * 0.32);
  else p.stamina = Math.min(1, p.stamina + dt * 0.2);

  if (p.inVehicle) {
    const target = p.moving ? 520 : 0;
    v.speed += Math.sign(target - v.speed) * Math.min(Math.abs(target - v.speed), 420 * dt);
    if (p.moving) v.angle = p.angle;
    const dx = Math.cos(v.angle) * v.speed * dt;
    const dy = Math.sin(v.angle) * v.speed * dt;
    p.x = v.x; p.y = v.y;
    const hit = moveAxis(dx, dy, 26);
    v.x = p.x; v.y = p.y;
    if (hit) {
      if (v.speed > 160 && bumpT === 0) { audio.play('bump'); bumpT = 0.5; }
      v.speed *= 0.35;
    }
    if (v.speed > 240 && Math.random() < 0.35)
      state.particles.push({ x: v.x - Math.cos(v.angle) * 40, y: v.y - Math.sin(v.angle) * 40,
        vx: 0, vy: -24, life: 0.5, color: '#d8c9a8', r: 3.5 });
  } else if (p.moving) {
    const speed = sprint ? 345 : 232;
    const hit = moveAxis(mx * speed * dt, my * speed * dt, 16);
    if (hit && bumpT === 0) { audio.play('bump'); bumpT = 0.6; }
  }
  // shard pickup
  for (const s of state.world.collectibles) {
    if (s.taken) continue;
    if (Math.hypot(s.x - p.x, s.y - p.y) < 40) {
      s.taken = true;
      state.shards++;
      audio.play('pickup');
      burst(s.x, s.y, '#ffc95e', 20);
      toast(`Lantern shard ${state.shards} / ${state.totalShards}`, 2.2);
      const q = state.quest;
      if (q.stage === 1 && state.shards >= 5) {
        const sora = state.world.npcs[2];
        setQuest(2, 'Bring the shards to Shrine Keeper Sora', { x: sora.x, y: sora.y, label: 'Sora' });
      } else if (q.stage === 3 && state.shards >= 13) {
        const mira = state.world.npcs[0];
        setQuest(4, 'Return to Elder Mira in Lantern Town', { x: mira.x, y: mira.y, label: 'Elder Mira' });
      } else if (q.stage === 1 || q.stage === 3) {
        q.target = nearestShard();
      }
    }
  }
  if (state.quest.stage === 1 || state.quest.stage === 3)
    state.quest.target = nearestShard();
  // camera follow
  const { W, H } = renderer.size;
  const tx = Math.min(Math.max(p.x - W / 2, 0), Math.max(0, WORLD_W - W));
  const ty = Math.min(Math.max(p.y - H / 2, 0), Math.max(0, WORLD_H - H));
  const k = 1 - Math.exp(-dt * 5.2);
  state.camera.x += (tx - state.camera.x) * k;
  state.camera.y += (ty - state.camera.y) * k;
}

// shot staging for screenshots (also harmless in normal play)
if (shot === 'start') {
  state.screen = 'title';
  state.dayT = 0.72;
  snapCamera();
} else if (shot === 'play') {
  const v = state.world.vehicle;
  v.x = 2380; v.y = 1470; v.angle = 0; v.speed = 0;
  state.player.x = v.x; state.player.y = v.y;
  state.player.angle = 0; state.player.inVehicle = true; state.player.moving = true;
  state.world.collectibles.slice(0, 7).forEach((s) => { s.taken = true; });
  state.shards = 7;
  state.quest = { stage: 2, objective: 'Bring the shards to Shrine Keeper Sora',
    target: { x: 2050, y: 500, label: 'Sora' } };
  state.screen = 'play';
  state.dayT = 0.38;
  state.elapsed = 321;
  state.toast = 'Quest updated: bring the shards to the shrine';
  state.toastT = 99;
  burst(2380, 1430, '#f2b84b', 16);
  snapCamera();
} else if (shot === 'end') {
  state.world.collectibles.slice(0, 13).forEach((s) => { s.taken = true; });
  state.shards = 13;
  state.elapsed = 754;
  state.dayT = 0.7;
  state.screen = 'win';
  state.player.x = 900; state.player.y = 1520;
  burst(820, 1420, '#ffd882', 30);
  burst(980, 1400, '#f2b84b', 30);
  snapCamera();
} else {
  snapCamera();
}

let last = performance.now();
let frames = 0;
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (state.screen === 'play') update(dt);
  else {
    state.particles = state.particles.filter((pt) => {
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 130 * dt; pt.life -= dt;
      return pt.life > 0;
    });
    for (const cl of state.clouds) {
      cl.x += dt * 14;
      if (cl.x > WORLD_W + 320) cl.x = -320;
    }
  }
  renderer.draw(state);
  if (++frames === 3) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
