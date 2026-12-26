// Lanternvale renderer: terrain, town, characters, day/night, lantern glow.
import { drawHud, drawOverlays } from './hud.js';

const TILE = 48;
const TILE_COLORS = [
  ['#6da354', '#659a4c', '#74ac5a'],
  ['#4a7a44', '#426e3e', '#52844a'],
  ['#3f74b0', '#3a6ea8', '#4680bc'],
  ['#dec084', '#d6b878', '#e6ca92'],
  ['#eef3f6', '#e4edf2', '#f6fafc'],
  ['#b59d74', '#ac9268', '#bfa87e'],
  ['#96754f', '#8c6c48', '#a07e56'],
  ['#d3bf96', '#c9b48a', '#dcc7a2'],
];
const hash = (x, y) => {
  let h = Math.imul(x + 1, 374761393) + Math.imul(y + 1, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0;
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function draw(state) {
    const { world, camera, player } = state;
    const now = Date.now();
    ctx.fillStyle = '#2c4a34';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(-Math.round(camera.x), -Math.round(camera.y));
    const c0 = Math.max(0, Math.floor(camera.x / TILE));
    const c1 = Math.min(world.cols - 1, Math.floor((camera.x + W) / TILE));
    const r0 = Math.max(0, Math.floor(camera.y / TILE));
    const r1 = Math.min(world.rows - 1, Math.floor((camera.y + H) / TILE));
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const t = world.tiles[r * world.cols + c];
        const v = Math.floor(hash(c, r) * 3);
        ctx.fillStyle = TILE_COLORS[t][v];
        ctx.fillRect(c * TILE, r * TILE, TILE + 1, TILE + 1);
        if (t === 2) {
          ctx.strokeStyle = 'rgba(220,240,255,0.35)';
          ctx.lineWidth = 2;
          const off = (now / 40 + hash(c, r) * 40) % 40;
          ctx.beginPath();
          ctx.moveTo(c * TILE + 6 + off * 0.4, r * TILE + 14 + v * 9);
          ctx.lineTo(c * TILE + 24 + off * 0.4, r * TILE + 14 + v * 9);
          ctx.stroke();
        } else if (t === 6) {
          ctx.strokeStyle = 'rgba(70,48,28,0.55)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(c * TILE, r * TILE + 8);
          ctx.lineTo(c * TILE + TILE, r * TILE + 8);
          ctx.moveTo(c * TILE, r * TILE + 40);
          ctx.lineTo(c * TILE + TILE, r * TILE + 40);
          ctx.stroke();
        } else if (t === 0 || t === 1) {
          ctx.fillStyle = 'rgba(255,255,240,0.10)';
          const gx = c * TILE + 8 + hash(c * 3, r) * 30;
          const gy = r * TILE + 10 + hash(c, r * 3) * 28;
          ctx.fillRect(gx, gy, 3, 7);
          ctx.fillRect(gx + 6, gy + 3, 3, 6);
        }
      }
    }
    const inView = (x, y, m = 90) =>
      x > camera.x - m && x < camera.x + W + m && y > camera.y - m && y < camera.y + H + m;
    for (const f of world.flowers) {
      if (!inView(f.x, f.y, 30)) continue;
      ctx.fillStyle = f.color;
      ctx.beginPath(); ctx.arc(f.x, f.y, 3.2, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,180,0.9)';
      ctx.beginPath(); ctx.arc(f.x, f.y, 1.3, 0, 7); ctx.fill();
    }
    for (const rock of world.rocks) {
      if (!inView(rock.x, rock.y, 60)) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.ellipse(rock.x + 3, rock.y + rock.r * 0.55, rock.r, rock.r * 0.4, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#8d9299';
      ctx.beginPath(); ctx.ellipse(rock.x, rock.y, rock.r, rock.r * 0.72, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#a8adb4';
      ctx.beginPath(); ctx.ellipse(rock.x - rock.r * 0.25, rock.y - rock.r * 0.25, rock.r * 0.5, rock.r * 0.34, -0.4, 0, 7); ctx.fill();
    }
    // road lantern posts
    const post = (x, y) => {
      if (!inView(x, y, 120)) return;
      ctx.strokeStyle = '#4a3826';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 44); ctx.stroke();
      const g = ctx.createRadialGradient(x, y - 50, 2, x, y - 50, 42);
      g.addColorStop(0, 'rgba(255,216,130,0.85)');
      g.addColorStop(1, 'rgba(255,180,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y - 50, 42, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd882';
      ctx.fillRect(x - 6, y - 58, 12, 15);
      ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 2;
      ctx.strokeRect(x - 6, y - 58, 12, 15);
    };
    for (let x = 420; x <= 3360; x += 280) post(x, 1422);
    for (let y = 620; y <= 2380; y += 280) post(852, y);
    post(760, 1360); post(1040, 1360); post(760, 1640); post(1040, 1640);
    // buildings sorted with trees/npcs/player by y for depth
    const drawBuilding = (b) => {
      if (!inView(b.x + b.w / 2, b.y + b.h / 2, 220)) return;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(b.x + 8, b.y + b.h - 6, b.w, 16);
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, b.y + 26, b.w, b.h - 26);
      ctx.strokeStyle = 'rgba(74,56,38,0.5)';
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x, b.y + 26, b.w, b.h - 26);
      ctx.fillStyle = b.roof;
      ctx.beginPath();
      ctx.moveTo(b.x - 10, b.y + 34);
      ctx.lineTo(b.x + b.w / 2, b.y - 22);
      ctx.lineTo(b.x + b.w + 10, b.y + 34);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.stroke();
      ctx.fillStyle = '#5a4028';
      ctx.fillRect(b.x + b.w / 2 - 13, b.y + b.h - 44, 26, 44);
      ctx.fillStyle = '#ffd882';
      ctx.fillRect(b.x + 16, b.y + 52, 20, 20);
      ctx.fillRect(b.x + b.w - 36, b.y + 52, 20, 20);
      ctx.strokeStyle = '#5a4028'; ctx.lineWidth = 2;
      ctx.strokeRect(b.x + 16, b.y + 52, 20, 20);
      ctx.strokeRect(b.x + b.w - 36, b.y + 52, 20, 20);
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      const tw = ctx.measureText(b.name).width + 16;
      ctx.fillStyle = 'rgba(58,42,26,0.92)';
      ctx.fillRect(b.x + b.w / 2 - tw / 2, b.y + b.h + 4, tw, 20);
      ctx.fillStyle = '#f6ead2';
      ctx.fillText(b.name, b.x + b.w / 2, b.y + b.h + 18);
      ctx.textAlign = 'left';
    };
    const drawTree = (t) => {
      if (!inView(t.x, t.y, 90)) return;
      ctx.fillStyle = 'rgba(0,0,0,0.20)';
      ctx.beginPath(); ctx.ellipse(t.x + 6, t.y + t.r * 0.7, t.r * 0.95, t.r * 0.34, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#5a4028';
      ctx.fillRect(t.x - 4, t.y - 4, 8, t.r * 0.8);
      if (t.type === 'pine') {
        const greens = ['#2e5c3a', '#356845', '#3f7750'];
        for (let i = 0; i < 3; i++) {
          const w = t.r * (1.25 - i * 0.3), top = t.y - t.r * (0.5 + i * 0.62);
          ctx.fillStyle = greens[i];
          ctx.beginPath();
          ctx.moveTo(t.x - w, top + t.r * 0.85);
          ctx.lineTo(t.x, top);
          ctx.lineTo(t.x + w, top + t.r * 0.85);
          ctx.closePath(); ctx.fill();
        }
        if (t.y < 560) {
          ctx.fillStyle = 'rgba(246,250,252,0.85)';
          ctx.beginPath();
          ctx.moveTo(t.x - t.r * 0.32, t.y - t.r * 1.55);
          ctx.lineTo(t.x, t.y - t.r * 1.95);
          ctx.lineTo(t.x + t.r * 0.32, t.y - t.r * 1.55);
          ctx.closePath(); ctx.fill();
        }
      } else {
        const blobs = [[0, -0.9, 1], [-0.62, -0.45, 0.72], [0.62, -0.45, 0.72], [0, -0.3, 0.85]];
        const greens = ['#4c8148', '#568c4e', '#43753f', '#5f9757'];
        blobs.forEach(([dx, dy, s], i) => {
          ctx.fillStyle = greens[i];
          ctx.beginPath();
          ctx.arc(t.x + dx * t.r, t.y + dy * t.r, t.r * s * 0.78, 0, 7);
          ctx.fill();
        });
      }
    };
    const drawShard = (s) => {
      if (s.taken || !inView(s.x, s.y, 90)) return;
      const bob = Math.sin(now / 420 + s.x * 0.01) * 5;
      const g = ctx.createRadialGradient(s.x, s.y + bob, 2, s.x, s.y + bob, 46);
      g.addColorStop(0, 'rgba(255,220,140,0.9)');
      g.addColorStop(1, 'rgba(255,180,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(s.x, s.y + bob, 46, 0, 7); ctx.fill();
      ctx.save();
      ctx.translate(s.x, s.y + bob);
      ctx.rotate(Math.PI / 4 + Math.sin(now / 700 + s.y) * 0.18);
      ctx.fillStyle = '#ffc95e';
      ctx.strokeStyle = '#a86e14';
      ctx.lineWidth = 2;
      ctx.fillRect(-9, -9, 18, 18);
      ctx.strokeRect(-9, -9, 18, 18);
      ctx.fillStyle = '#fff3cf';
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
    };
    const drawPerson = (x, y, color, name, isPlayer) => {
      const bob = isPlayer && player.moving ? Math.abs(Math.sin(now / 110)) * 3 : Math.sin(now / 600 + x) * 1.2;
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath(); ctx.ellipse(x, y + 16, 15, 6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x - 13, y + 16 - bob);
      ctx.quadraticCurveTo(x - 11, y - 12 - bob, x, y - 14 - bob);
      ctx.quadraticCurveTo(x + 11, y - 12 - bob, x + 13, y + 16 - bob);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f2c9a0';
      ctx.beginPath(); ctx.arc(x, y - 20 - bob, 9.5, 0, 7); ctx.fill();
      ctx.fillStyle = isPlayer ? '#2a6a6e' : color;
      ctx.beginPath(); ctx.arc(x, y - 23 - bob, 10.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
      if (isPlayer) {
        ctx.fillStyle = '#e86a5a';
        ctx.fillRect(x - 9, y - 13 - bob, 18, 5);
        const lx = x + Math.cos(player.angle) * 18, ly = y - 2 - bob + Math.sin(player.angle) * 8;
        const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, 54);
        g.addColorStop(0, 'rgba(255,220,140,0.85)');
        g.addColorStop(1, 'rgba(255,180,60,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(lx, ly, 54, 0, 7); ctx.fill();
        ctx.fillStyle = '#ffd882';
        ctx.fillRect(lx - 5, ly - 7, 10, 13);
        ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 1.6;
        ctx.strokeRect(lx - 5, ly - 7, 10, 13);
      }
      if (name) {
        ctx.font = '600 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(20,26,40,0.85)';
        ctx.lineWidth = 3.5;
        ctx.strokeText(name, x, y - 40 - bob);
        ctx.fillStyle = '#fff6dd';
        ctx.fillText(name, x, y - 40 - bob);
        ctx.textAlign = 'left';
      }
    };
    const drawVehicle = (v) => {
      if (!inView(v.x, v.y, 140)) return;
      ctx.save();
      ctx.translate(v.x, v.y);
      ctx.rotate(v.angle);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath(); ctx.ellipse(2, 20, 44, 12, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#8a5f36';
      ctx.fillRect(-38, -20, 76, 40);
      ctx.strokeStyle = '#5a3d20'; ctx.lineWidth = 3;
      ctx.strokeRect(-38, -20, 76, 40);
      ctx.strokeStyle = 'rgba(90,61,32,0.7)'; ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(-38, i * 13); ctx.lineTo(38, i * 13); ctx.stroke();
      }
      ctx.fillStyle = '#c9a86a';
      ctx.fillRect(-30, -14, 26, 28);
      ctx.fillStyle = '#3a2c1c';
      for (const [wx, wy] of [[-26, -24], [26, -24], [-26, 24], [26, 24]]) {
        ctx.beginPath(); ctx.arc(wx, wy, 10, 0, 7); ctx.fill();
        ctx.fillStyle = '#8a6a42';
        ctx.beginPath(); ctx.arc(wx, wy, 4, 0, 7); ctx.fill();
        ctx.fillStyle = '#3a2c1c';
      }
      ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(34, 0); ctx.lineTo(34, -34); ctx.stroke();
      const g = ctx.createRadialGradient(34, -42, 2, 34, -42, 58);
      g.addColorStop(0, 'rgba(255,220,140,0.9)');
      g.addColorStop(1, 'rgba(255,180,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(34, -42, 58, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd882';
      ctx.fillRect(27, -51, 14, 17);
      ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 2;
      ctx.strokeRect(27, -51, 14, 17);
      ctx.restore();
      if (player.inVehicle) drawPerson(v.x - Math.cos(v.angle) * 8, v.y - 14, '#2a6a6e', null, false);
    };
    const drawWindmill = () => {
      const x = 1500, y = 2250;
      if (!inView(x, y, 260)) return;
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath(); ctx.ellipse(x + 8, y + 66, 52, 14, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#e6dbc2';
      ctx.beginPath();
      ctx.moveTo(x - 38, y + 66); ctx.lineTo(x - 20, y - 86);
      ctx.lineTo(x + 20, y - 86); ctx.lineTo(x + 38, y + 66);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#a84a3a';
      ctx.beginPath();
      ctx.moveTo(x - 28, y - 84); ctx.lineTo(x, y - 126); ctx.lineTo(x + 28, y - 84);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5a4028';
      ctx.fillRect(x - 11, y + 24, 22, 42);
      ctx.fillStyle = '#ffd882';
      ctx.fillRect(x - 9, y - 52, 18, 18);
      ctx.save();
      ctx.translate(x, y - 96);
      ctx.rotate(now / 2600);
      ctx.fillStyle = 'rgba(246,241,228,0.95)';
      ctx.strokeStyle = '#8a6a42';
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(14, -78); ctx.lineTo(30, -78); ctx.lineTo(8, 0);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#5a4028';
      ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.fill();
      ctx.restore();
    };
    const drawShrine = () => {
      const x = 2050, y = 420;
      if (!inView(x, y, 260)) return;
      ctx.fillStyle = '#9aa0a8';
      ctx.fillRect(x - 62, y - 66, 16, 96);
      ctx.fillRect(x + 46, y - 66, 16, 96);
      ctx.fillStyle = '#7e858e';
      ctx.fillRect(x - 84, y - 92, 168, 18);
      ctx.fillRect(x - 70, y - 66, 140, 12);
      const g = ctx.createRadialGradient(x, y - 18, 3, x, y - 18, 84);
      g.addColorStop(0, 'rgba(255,224,150,0.95)');
      g.addColorStop(1, 'rgba(255,180,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y - 18, 84, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffe2a0';
      ctx.fillRect(x - 15, y - 36, 30, 36);
      ctx.strokeStyle = '#5a4028'; ctx.lineWidth = 2.5;
      ctx.strokeRect(x - 15, y - 36, 30, 36);
    };
    world.collectibles.forEach(drawShard);
    const entities = [];
    for (const b of world.buildings) entities.push({ y: b.y + b.h, fn: () => drawBuilding(b) });
    for (const t of world.trees) entities.push({ y: t.y + 10, fn: () => drawTree(t) });
    for (const n of world.npcs) entities.push({ y: n.y + 16, fn: () => drawPerson(n.x, n.y, n.color, n.name, false) });
    entities.push({ y: world.vehicle.y + 24, fn: () => drawVehicle(world.vehicle) });
    entities.push({ y: 2316, fn: drawWindmill });
    entities.push({ y: 452, fn: drawShrine });
    if (!player.inVehicle)
      entities.push({ y: player.y + 16, fn: () => drawPerson(player.x, player.y, '#2a6a6e', null, true) });
    entities.sort((a, b) => a.y - b.y).forEach((e) => e.fn());
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const cl of state.clouds) {
      if (!inView(cl.x, cl.y, 320)) continue;
      ctx.fillStyle = 'rgba(24,34,52,0.13)';
      ctx.beginPath();
      ctx.ellipse(cl.x, cl.y, 150 * cl.s, 52 * cl.s, 0.2, 0, 7);
      ctx.ellipse(cl.x + 90 * cl.s, cl.y + 18 * cl.s, 110 * cl.s, 42 * cl.s, 0.2, 0, 7);
      ctx.fill();
    }
    ctx.restore();
    // day / night tint
    const d = state.dayT;
    const night = d < 0.24 || d > 0.82 ? 0.42 : d > 0.68 ? (d - 0.68) / 0.14 * 0.42 : d < 0.32 ? (0.32 - d) / 0.08 * 0.42 : 0;
    const dusk = Math.max(0, 1 - Math.abs(d - 0.74) / 0.09) * 0.20 +
      Math.max(0, 1 - Math.abs(d - 0.27) / 0.07) * 0.14;
    if (dusk > 0.01) { ctx.fillStyle = `rgba(240,130,60,${dusk})`; ctx.fillRect(0, 0, W, H); }
    if (night > 0.01) {
      ctx.fillStyle = `rgba(16,24,58,${night})`;
      ctx.fillRect(0, 0, W, H);
      const px = player.x - camera.x, py = player.y - camera.y;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(px, py, 10, px, py, 240);
      g.addColorStop(0, `rgba(255,196,96,${0.34 * (night / 0.42)})`);
      g.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(px, py, 240, 0, 7); ctx.fill();
      ctx.restore();
    }
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(8,12,24,0.30)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
    drawHud(ctx, state, W, H);
    drawOverlays(ctx, state, W, H);
  }
  return { draw, get size() { return { W, H }; } };
}
