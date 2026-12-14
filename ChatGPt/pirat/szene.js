'use strict';
function seaScene(canvas, bay, fleet) {
  const c = canvas.getContext('2d', { alpha: false });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sky = document.createElement('canvas');
  let w,
    h,
    line,
    scale,
    unit,
    time = 0,
    shake = 0;
  let sparks = [],
    labels = [],
    smoke = [];
  const tau = 2 * Math.PI;
  const rand = Math.random;

  // Preserve the island silhouettes at the edges on narrow screens.
  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    scale = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(4e6 / (w * h)));
    canvas.width = sky.width = Math.round(w * scale);
    canvas.height = sky.height = Math.round(h * scale);
    line = h * (h < 410 ? 0.634 : h < 551 ? 0.661 : 0.682);
    unit = Math.min(w * 0.306, h * 0.313);
    const bg = sky.getContext('2d');
    bg.scale(scale, scale);
    const horizon = line - Math.min(unit * 0.38, h * 0.116);
    const bh = Math.min(horizon / 0.72, w * 1.14);
    const top = horizon - bh * 0.72;
    bg.drawImage(bay, 0, top, w, bh);
    if (top > 0) {
      const blue = bg.createLinearGradient(0, 0, 0, top + bh * 0.27);
      blue.addColorStop(0, '#06489d');
      blue.addColorStop(top / (top + bh * 0.27), '#056cc2');
      blue.addColorStop(1, '#058ad900');
      bg.fillStyle = blue;
      bg.fillRect(0, 0, w, top + bh * 0.27);
    }
    const deep = bg.createLinearGradient(0, horizon, 0, h);
    deep.addColorStop(0, '#06cfd400');
    deep.addColorStop(0.21, '#00b8c5c9');
    deep.addColorStop(0.47, '#028cb0');
    deep.addColorStop(1, '#023669');
    bg.fillStyle = deep;
    bg.fillRect(0, horizon, w, h - horizon);
  }
  function dot(x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
  }
  function ring(x, y, r, width, color) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.stroke();
  }
  function wave(y, amp, phase, color, edge) {
    c.beginPath();
    c.moveTo(-20, h + 20);
    const period = Math.min(w * 0.093, 78);
    for (let i = -20; i <= w + 28; i += 6) {
      const t = i / period;
      c.lineTo(i, y + amp * (Math.sin(t + phase) + 0.4 * Math.sin(t * 2.7 - phase)));
    }
    c.lineTo(w + 28, h + 20);
    c.fillStyle = color;
    c.fill();
    c.strokeStyle = edge;
    c.lineWidth = 1.6;
    c.stroke();
  }
  function foam(x, y, size) {
    c.save();
    c.translate(x, y);
    for (let j = 0; j < 65; j++) {
      const t = j * 71.73;
      const a = Math.sin(t) * 0.5;
      const b = Math.cos(t * 3 + time * 3);
      c.fillStyle = j % 3 ? '#dcffffe0' : '#53f1f8';
      c.beginPath();
      c.ellipse(
        size * (a - 0.04),
        size * (0.018 * b - 0.006),
        size * (0.048 + 0.036 * Math.cos(t)),
        size * (0.012 + 0.006 * b),
        0,
        0,
        tau,
      );
      c.fill();
    }
    c.restore();
  }
  function ship(index, x, size, fall, health) {
    const dir = index ? -1 : 1;
    const roll = Math.sin(time * 2.2 + index * 2);
    const y = line + roll * size * 0.018;
    c.save();
    c.beginPath();
    c.rect(-20, 0, w + 40, line + size * 0.018);
    c.clip();
    c.translate(x, y + size * (fall * fall * 1.32));
    c.scale(dir, 1);
    c.rotate(roll * 0.036 + fall * 0.55);
    const tile = fleet.width / 2;
    const sy = index < 2 ? 0 : tile;
    c.drawImage(fleet, (index % 2) * tile, sy, tile, tile, -size * 0.46, -size * 0.918, size, size);
    if (health < 0.38 && !fall) {
      for (let j = 0; j < 6; j++) {
        const f = (time * 1.1 + j / 6) % 1;
        dot(
          size * (-0.31 - 0.09 * f + 0.035 * Math.sin(j + time * 4)),
          size * (-0.23 - f * 0.39),
          size * (0.04 + f * 0.08),
          'rgba(42,36,53,' + 0.56 * (1 - f) + ')',
        );
      }
    }
    c.restore();
    if (fall < 0.96) foam(x, line, size * (1 - fall * 0.55));
  }
  function event(e) {
    const hit = ['hit', 'hurt', 'sink', 'block', 'miss'].includes(e.type);
    const boom = e.type === 'sink';
    if (e.label) labels.push({ text: e.label, x: e.x, color: e.color, life: 1 });
    if (e.type === 'guard') return;
    if (hit && !reduced.matches) shake = boom ? 7 : e.type === 'miss' ? 0 : 3.5;
    const palette =
      e.type === 'miss' || e.type === 'block'
        ? ['#fff', '#94ffff', '#0feaff']
        : ['#fff6b8', '#ffca32', '#ff610d'];
    if (hit && e.type !== 'miss') smoke.push({ x: e.x, age: 0, boom });
    for (let i = 0; i < (reduced.matches ? 5 : boom ? 90 : hit ? 38 : 14); i++) {
      sparks.push({
        x: e.x,
        y: e.type === 'miss' ? 0 : -0.16,
        vx: (rand() - 0.5) * (boom ? 2.45 : 1.55),
        vy: -rand() * (boom ? 2.5 : 1.6),
        age: 0,
        max: 0.22 + rand() * 0.45,
        r: rand() * 0.024 + 0.009,
        color: palette[i % 3],
      });
    }
  }
  function effects(dt) {
    for (const p of smoke) {
      p.age += dt;
      const f = p.age / 0.43;
      if (f >= 1) continue;
      const r = unit * (0.05 + f * (p.boom ? 0.61 : 0.34));
      c.globalAlpha = 1 - f;
      for (let j = 0; j < 8; j++) {
        const a = (tau * j) / 8;
        dot(p.x * w + Math.cos(a) * r, line - unit * 0.16 + Math.sin(a) * r, r * 0.46, '#fe6a20');
      }
      dot(p.x * w, line - unit * 0.16, r * 1.08, '#ffe45a');
      dot(p.x * w, line - unit * 0.16, r * 0.75, '#fff6d2');
    }
    smoke = smoke.filter((p) => p.age < 0.43);
    for (const p of sparks) {
      p.age += dt;
      const t = p.age;
      if (t >= p.max) continue;
      c.globalAlpha = 1 - t / p.max;
      dot(p.x * w + unit * p.vx * t, line + unit * (p.y + p.vy * t + 2.6 * t * t), unit * p.r, p.color);
    }
    sparks = sparks.filter((p) => p.age < p.max);
    c.globalAlpha = 1;
    const fs = Math.min(30, Math.max(16, unit * 0.127));
    c.font = '1000 ' + fs + 'px Arial,sans-serif';
    c.textAlign = 'center';
    c.lineJoin = 'round';
    for (const p of labels) {
      p.life -= dt;
      const lim = c.measureText(p.text).width / 2 + 6;
      const x = Math.max(lim, Math.min(w - lim, p.x * w));
      const y = line - unit * (0.9 + (1 - p.life) * 0.45);
      c.globalAlpha = Math.max(0, Math.min(1, p.life * 3));
      c.lineWidth = 5;
      c.strokeStyle = '#351932';
      c.strokeText(p.text, x, y);
      c.fillStyle = p.color;
      c.fillText(p.text, x, y);
    }
    labels = labels.filter((p) => p.life > 0);
    c.globalAlpha = 1;
  }
  function curve(from, to, t, rival) {
    const height = Math.min(h * (rival ? 0.355 : 0.29), w * 0.455);
    return [(from + (to - from) * t) * w, line - unit * 0.16 - 4 * t * (1 - t) * height];
  }
  function sights(s) {
    const x = Kaperkurs.target(s);
    const good = Kaperkurs.onTarget(s);
    const hue = good ? '#ffeb50' : '#fff';
    const [tx, ty] = curve(0.215, x, 1, false);
    const r = Math.min(24, Math.max(12, unit * 0.086));
    for (let i = 1; i < 23; i++) {
      const [a, b] = curve(0.215, x, i / 23, false);
      dot(a, b, r * 0.26, '#133454a8');
      dot(a, b, r * 0.17, hue);
    }
    for (const [width, color] of [
      [6, '#39243a'],
      [3, hue],
    ]) {
      ring(tx, ty, r, width, color);
      c.beginPath();
      for (let j = 0; j < 4; j++) {
        const a = (j * Math.PI) / 2;
        c.moveTo(tx + r * 0.6 * Math.cos(a), ty + r * 0.6 * Math.sin(a));
        c.lineTo(tx + r * 1.38 * Math.cos(a), ty + r * 1.38 * Math.sin(a));
      }
      c.stroke();
    }
    dot(tx, ty, 3, hue);
  }
  function ball(b) {
    if (b.age < 0) return;
    const t = b.age / b.duration;
    const r = Math.max(7, unit * 0.048);
    for (let j = 11; j >= 0; j--) {
      const u = t - j * 0.01;
      if (u < 0) continue;
      const [x, y] = curve(b.from, b.to, u, b.side < 0);
      if (j > 0) {
        c.globalAlpha = 1 - j / 12;
        dot(x, y, r * (1.6 - j * 0.09), b.side < 0 ? '#ff3e03' : '#0acaff');
        dot(x, y, r * (1.1 - j * 0.07), b.side < 0 ? '#ffe045' : '#f6ffff');
      } else {
        c.globalAlpha = 1;
        dot(x, y, r + 2, b.side < 0 ? '#ffce37' : 'white');
        dot(x, y, r, b.side < 0 ? '#a52216' : '#102444');
        dot(x - r * 0.28, y - r * 0.4, r * 0.29, '#fff9bc');
      }
    }
  }
  function draw(s, dt) {
    time += reduced.matches ? 0 : dt;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(sky, 0, 0);
    c.scale(scale, scale);
    if (shake > 0.2) {
      c.translate((rand() - 0.5) * shake, (rand() - 0.5) * shake);
      shake *= Math.exp(-dt * 12);
    }
    const menu = s.mode === 'menu';
    const size = menu ? Math.min(h * 0.374, w * 0.365) : unit;
    const progress = 1 - s.delay / 1.25;
    const left = menu ? 0.216 : 0.18;
    const right = menu ? 0.784 : s.x;
    wave(line - size * 0.055, size * 0.016, time * 1.7, '#059abd52', '#91fffaaa');
    ship(0, w * left, size, s.mode === 'loss' ? progress : s.mode === 'over' ? 1 : 0, s.hp / s.max);
    ship(
      menu ? 1 : s.kind + 1,
      w * right,
      size * (!menu && s.kind === 2 ? 1.13 : 1),
      s.mode === 'win' ? progress : s.mode === 'loot' ? 1 : 0,
      s.enemy / s.enemyMax,
    );
    wave(line + size * 0.022, size * 0.013, time * 2.2, '#017eac59', '#83fff7');
    wave(line + size * 0.098, size * 0.023, -time * 1.5, '#00458747', '#42dfe2a6');
    wave(line + size * 0.278, size * 0.026, time, '#00275c57', '#27b8d594');
    for (let i = 0; i < 80; i++) {
      const f = (i * 17.73) % 1;
      const x = ((i * 73.37 + time * 5) % (w + 40)) - 20;
      const y = line + f * f * (h - line);
      c.fillStyle = 'rgba(170,255,255,' + (0.22 + 0.16 * Math.cos(i + time * 3)) + ')';
      c.fillRect(x, y, 3 + (i % 20), 1.8);
    }
    if (s.block > 0) {
      const cx = w * 0.18,
        cy = line - unit * 0.27;
      dot(cx, cy, unit * 0.51, '#48eaff55');
      ring(cx, cy, unit * 0.51, 4, '#c4fffe');
      ring(cx, cy, unit * 0.54, 2, '#26faff');
    }
    if (s.aim !== null) sights(s);
    for (const b of s.balls) ball(b);
    effects(dt);
  }
  resize();
  return {
    resize,
    draw,
    event,
    clear() {
      sparks = [];
      smoke = [];
      labels = [];
      shake = 0;
    },
  };
}
