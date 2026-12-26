// Lanternvale HUD and overlays: objective, minimap, dialogue, title, map, win.
const CREAM = '#f6f1e4';
const AMBER = '#f2b84b';
const PANEL = 'rgba(16,20,32,0.72)';
const TILE_COLORS = ['#5d8a4a', '#3d6b3a', '#3a6ea8', '#d9b878', '#e8eef2', '#b09a72', '#8a6a4a', '#cbb98f'];
const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 3;
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(246,241,228,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}
function wrap(ctx, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines;
}
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function drawMinimap(ctx, state, x, y, w, h, labels) {
  const { world, player, quest } = state;
  const sx = w / 3840, sy = h / 2880;
  ctx.save();
  rr(ctx, x, y, w, h, 10);
  ctx.clip();
  const step = labels ? 1 : 2;
  for (let r = 0; r < world.rows; r += step) {
    for (let c = 0; c < world.cols; c += step) {
      ctx.fillStyle = TILE_COLORS[world.tiles[r * world.cols + c]];
      ctx.fillRect(x + c * 48 * sx, y + r * 48 * sy, 48 * step * sx + 1, 48 * step * sy + 1);
    }
  }
  for (const lm of world.landmarks) {
    ctx.fillStyle = '#fff6dd';
    ctx.beginPath();
    ctx.arc(x + lm.x * sx, y + lm.y * sy, labels ? 4 : 2.5, 0, 7);
    ctx.fill();
    if (labels) {
      ctx.font = `600 15px ${FONT}`;
      ctx.fillStyle = '#1d2436';
      ctx.strokeStyle = 'rgba(246,241,228,0.85)';
      ctx.lineWidth = 3;
      const tx = Math.min(x + w - 150, x + lm.x * sx + 8);
      ctx.strokeText(lm.name, tx, y + lm.y * sy + 5);
      ctx.fillText(lm.name, tx, y + lm.y * sy + 5);
    }
  }
  const v = world.vehicle;
  ctx.fillStyle = '#8a5a2a';
  ctx.fillRect(x + v.x * sx - 3, y + v.y * sy - 3, 6, 6);
  if (quest.target) {
    const pulse = 6 + 3 * Math.sin(Date.now() / 220);
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x + quest.target.x * sx, y + quest.target.y * sy, pulse, 0, 7);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(x + player.x * sx, y + player.y * sy);
  ctx.rotate(player.angle);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1d2436';
  ctx.beginPath();
  ctx.moveTo(8, 0); ctx.lineTo(-6, -5); ctx.lineTo(-3, 0); ctx.lineTo(-6, 5);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  rr(ctx, x, y, w, h, 10);
  ctx.strokeStyle = 'rgba(246,241,228,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function drawHud(ctx, state, W, H) {
  if (state.screen === 'title' || state.screen === 'win') return;
  const { quest, player } = state;
  panel(ctx, 16, 16, 330, 118);
  ctx.fillStyle = AMBER;
  ctx.font = `700 13px ${FONT}`;
  ctx.fillText('QUEST', 34, 42);
  ctx.fillStyle = CREAM;
  ctx.font = `600 17px ${FONT}`;
  wrap(ctx, quest.objective, 296).slice(0, 2).forEach((l, i) => ctx.fillText(l, 34, 66 + i * 21));
  const glow = ctx.createRadialGradient(42, 112, 1, 42, 112, 12);
  glow.addColorStop(0, 'rgba(255,214,120,0.95)');
  glow.addColorStop(1, 'rgba(255,180,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(42, 112, 12, 0, 7); ctx.fill();
  ctx.fillStyle = AMBER;
  ctx.save();
  ctx.translate(42, 112); ctx.rotate(Math.PI / 4);
  ctx.fillRect(-4.5, -4.5, 9, 9);
  ctx.restore();
  ctx.fillStyle = CREAM;
  ctx.font = `600 15px ${FONT}`;
  ctx.fillText(`Lantern shards  ${state.shards} / ${state.totalShards}`, 60, 118);
  ctx.fillText(fmtTime(state.elapsed), 252, 118);
  // stamina
  ctx.fillStyle = 'rgba(246,241,228,0.22)';
  rr(ctx, 16, 146, 150, 9, 5); ctx.fill();
  ctx.fillStyle = player.stamina > 0.25 ? '#9fd67a' : '#e88a5a';
  if (player.stamina > 0.01) { rr(ctx, 16, 146, 150 * player.stamina, 9, 5); ctx.fill(); }
  if (state.muted) {
    ctx.fillStyle = 'rgba(246,241,228,0.7)';
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('muted (N)', 176, 155);
  }
  drawMinimap(ctx, state, W - 248, 16, 232, 174, false);
  ctx.fillStyle = 'rgba(16,20,32,0.55)';
  const hint = 'WASD move · Shift sprint · E talk / ride · M map · P pause · N mute';
  ctx.font = `500 13px ${FONT}`;
  const hw = ctx.measureText(hint).width + 24;
  rr(ctx, 16, H - 44, hw, 30, 9); ctx.fill();
  ctx.fillStyle = 'rgba(246,241,228,0.92)';
  ctx.fillText(hint, 28, H - 24);
  if (state.toast) {
    ctx.font = `600 16px ${FONT}`;
    const tw = ctx.measureText(state.toast).width + 40;
    panel(ctx, (W - tw) / 2, 24, tw, 42);
    ctx.fillStyle = CREAM;
    ctx.textAlign = 'center';
    ctx.fillText(state.toast, W / 2, 51);
    ctx.textAlign = 'left';
  }
  if (state.dialogue) {
    const bw = Math.min(680, W - 80), bx = (W - bw) / 2, by = H - 168;
    panel(ctx, bx, by, bw, 108);
    ctx.fillStyle = AMBER;
    ctx.font = `700 16px ${FONT}`;
    ctx.fillText(state.dialogue.name, bx + 24, by + 34);
    ctx.fillStyle = CREAM;
    ctx.font = `500 17px ${FONT}`;
    wrap(ctx, state.dialogue.text, bw - 48).slice(0, 3)
      .forEach((l, i) => ctx.fillText(l, bx + 24, by + 62 + i * 22));
    ctx.fillStyle = 'rgba(246,241,228,0.6)';
    ctx.font = `500 12px ${FONT}`;
    ctx.fillText('E to continue', bx + bw - 96, by + 96);
  }
  // waypoint edge arrow
  const t = quest.target;
  if (t && state.screen === 'play') {
    const sx = t.x - state.camera.x, sy = t.y - state.camera.y;
    if (sx < 40 || sx > W - 40 || sy < 40 || sy > H - 40) {
      const cx = Math.min(Math.max(sx, 56), W - 56);
      const cy = Math.min(Math.max(sy, 70), H - 70);
      const ang = Math.atan2(sy - cy, sx - cx);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.fillStyle = AMBER;
      ctx.strokeStyle = 'rgba(29,36,54,0.8)';
      ctx.beginPath();
      ctx.moveTo(16, 0); ctx.lineTo(-8, -10); ctx.lineTo(-3, 0); ctx.lineTo(-8, 10);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      const dist = Math.round(Math.hypot(t.x - player.x, t.y - player.y) / 48);
      ctx.font = `700 13px ${FONT}`;
      ctx.fillStyle = '#fff6dd';
      ctx.strokeStyle = 'rgba(29,36,54,0.85)';
      ctx.lineWidth = 3;
      ctx.strokeText(`${dist}m`, cx - 14, cy + 30);
      ctx.fillText(`${dist}m`, cx - 14, cy + 30);
    }
  }
}

export function drawOverlays(ctx, state, W, H) {
  const center = (text, y, font, color) => {
    ctx.font = font; ctx.fillStyle = color; ctx.textAlign = 'center';
    ctx.fillText(text, W / 2, y); ctx.textAlign = 'left';
  };
  if (state.screen === 'title') {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(13,18,36,0.25)');
    g.addColorStop(0.65, 'rgba(13,18,36,0.55)');
    g.addColorStop(1, 'rgba(13,18,36,0.88)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.shadowColor = 'rgba(242,184,75,0.65)';
    ctx.shadowBlur = 34;
    center('Lanternvale', H * 0.30, `800 92px Georgia, serif`, '#ffe9b8');
    ctx.restore();
    center('An open-world lantern quest', H * 0.30 + 48, `600 24px ${FONT}`, CREAM);
    center('The vale lanterns went dark. Cross pinewood, river, desert and lake,', H * 0.30 + 96, `500 18px ${FONT}`, 'rgba(246,241,228,0.9)');
    center('gather the scattered shards, and bring the light home.', H * 0.30 + 122, `500 18px ${FONT}`, 'rgba(246,241,228,0.9)');
    const lines = [
      'WASD / Arrows — walk        Shift — sprint',
      'E — talk, ride the lantern cart        M — map        P — pause',
    ];
    lines.forEach((l, i) => center(l, H * 0.62 + i * 30, `500 17px ${FONT}`, 'rgba(246,241,228,0.85)'));
    const pulse = 0.65 + 0.35 * Math.sin(Date.now() / 380);
    ctx.globalAlpha = pulse;
    center('Press Enter to begin', H * 0.78, `700 26px ${FONT}`, AMBER);
    ctx.globalAlpha = 1;
  } else if (state.screen === 'pause') {
    ctx.fillStyle = 'rgba(13,18,36,0.55)';
    ctx.fillRect(0, 0, W, H);
    center('Paused', H * 0.44, `800 54px Georgia, serif`, '#ffe9b8');
    center('P or Esc to resume · M for map', H * 0.44 + 44, `500 18px ${FONT}`, CREAM);
  } else if (state.screen === 'win') {
    const g = ctx.createRadialGradient(W / 2, H * 0.42, 60, W / 2, H * 0.42, Math.max(W, H) * 0.75);
    g.addColorStop(0, 'rgba(80,52,16,0.35)');
    g.addColorStop(1, 'rgba(13,18,36,0.82)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.shadowColor = 'rgba(242,184,75,0.8)';
    ctx.shadowBlur = 36;
    center('The vale glows again!', H * 0.36, `800 64px Georgia, serif`, '#ffe9b8');
    ctx.restore();
    center('Every lantern in Lanternvale burns warm once more.', H * 0.36 + 46, `500 20px ${FONT}`, CREAM);
    center(`Time  ${fmtTime(state.elapsed)}      Shards  ${state.shards} / ${state.totalShards}`,
      H * 0.52, `700 24px ${FONT}`, AMBER);
    center('Press R to play again', H * 0.64, `600 20px ${FONT}`, CREAM);
  } else if (state.screen === 'map') {
    ctx.fillStyle = 'rgba(13,18,36,0.72)';
    ctx.fillRect(0, 0, W, H);
    const mw = Math.min(W - 120, (H - 170) * (3840 / 2880));
    const mh = mw * (2880 / 3840);
    const mx = (W - mw) / 2, my = (H - mh) / 2 + 16;
    panel(ctx, mx - 18, my - 58, mw + 36, mh + 96);
    center('Map of Lanternvale', my - 22, `800 30px Georgia, serif`, '#ffe9b8');
    drawMinimap(ctx, state, mx, my, mw, mh, true);
    center('M or Esc to close', my + mh + 30, `500 15px ${FONT}`, 'rgba(246,241,228,0.85)');
  }
}
