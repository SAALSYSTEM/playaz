// Coordinates are fractions of the arena width. All times are in game seconds.
'use strict';
const Kaperkurs = (() => {
  const crews = [
    { name: 'Rotbart', hull: 68, period: 3.85, travel: 1.55, power: 17 },
    { name: 'Geisterbraut', hull: 87, period: 3.35, travel: 1.2, power: 19 },
    { name: 'Goldkrone', hull: 132, period: 3.65, travel: 1.45, power: 14 },
  ];
  const perks = {
    sail: ['Rückenwind', '20 % weniger Ladezeit'],
    heart: ['Werft', 'Bis zu 40 Leben zurück und 10 mehr als Maximum'],
    bolt: ['Pulverfass', 'Jeder Treffer macht 6 mehr Schaden'],
    shield: ['Eisenschild', 'Schild hält 0,15 Sekunden länger'],
    star: ['Goldauge', 'Volltreffer machen 15 mehr Schaden'],
    anchor: ['Beutezug', 'Ab jetzt 25 % mehr Punkte'],
  };
  const maxLevel = { sail: 3, shield: 3, bolt: 8 };
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  function create(random = Math.random) {
    const s = {
      random,
      mode: 'menu',
      round: 0,
      time: 0,
      hp: 100,
      max: 100,
      damage: 26,
      reload: 0.76,
      shieldTime: 0.62,
      extra: 0,
      multiplier: 1,
      score: 0,
      sunk: 0,
      streak: 0,
      bestStreak: 0,
      shots: 0,
      hits: 0,
      parries: 0,
      levels: {},
      events: [],
      balls: [],
      choices: [],
      x: 0.81,
      kind: 0,
      aim: null,
      block: 0,
      guardCD: 0,
      cooldown: 0,
    };
    return s;
  }
  function emit(s, type, x, label = '', color = '#ffda47') {
    s.events.push({ type, x, label, color });
  }
  function enemyX(s, t) {
    const level = Math.min(1, (s.round - 1) / 7);
    const pace = [1.12, 2.1, 1.42][s.kind] + level * 0.6;
    const amplitude = [0.029, 0.077, 0.052][s.kind] + level * 0.035;
    return s.center + amplitude * Math.sin(t * pace + s.phase);
  }
  function next(s) {
    s.round++;
    s.kind = (s.round - 1) % 3;
    s.lap = Math.floor((s.round - 1) / 3);
    const crew = crews[s.kind];
    s.name = crew.name;
    s.enemy = s.enemyMax = crew.hull + s.lap * 42;
    s.center = s.round === 1 ? 0.755 : 0.69 + s.random() * 0.06;
    s.phase = s.random() * Math.PI * 2;
    s.time = 0;
    s.x = enemyX(s, 0);
    s.attack = s.round === 1 ? 2.45 : 1.65;
    s.block = s.cooldown = s.guardCD = 0;
    s.aim = null;
    s.balls.length = 0;
    s.choices = [];
    s.mode = 'fight';
  }
  function startAim(s) {
    if (s.mode === 'fight' && s.aim === null && s.cooldown <= 0) s.aim = 0;
  }
  function target(s) {
    // Smooth reversal lets the player wait for a second pass.
    return 0.69 - 0.305 * Math.cos(s.aim * 2.34);
  }
  const flight = 0.59;
  // Gold accounts for movement during flight, including the fast ghost ship.
  function onTarget(s) {
    return Math.abs(target(s) - enemyX(s, s.time + flight)) <= 0.105;
  }
  function fire(s) {
    if (s.aim === null || s.mode !== 'fight') return;
    s.balls.push({ side: 1, from: 0.215, to: target(s), duration: flight, age: 0 });
    s.shots++;
    s.cooldown = s.reload;
    s.aim = null;
    emit(s, 'fire', 0.215);
  }
  function guard(s) {
    if (s.mode !== 'fight' || s.guardCD > 0) return;
    s.block = s.shieldTime;
    s.guardCD = 2.05;
    emit(s, 'guard', 0.18);
  }
  function loot(s) {
    const pool = Object.keys(perks).filter((k) => !maxLevel[k] || (s.levels[k] || 0) < maxLevel[k]);
    const picks = [];
    function take(k) {
      picks.push(k);
      pool.splice(pool.indexOf(k), 1);
    }
    if (s.hp <= s.max * 0.65) take('heart');
    if (pool.includes('bolt') && s.round % 3 === 1) take('bolt');
    while (picks.length < 3) take(pool[Math.floor(s.random() * pool.length)]);
    return picks;
  }
  function choose(s, k) {
    if (s.mode !== 'loot' || !s.choices.includes(k)) return;
    s.levels[k] = (s.levels[k] || 0) + 1;
    switch (k) {
      case 'sail':
        s.reload *= 0.8;
        break;
      case 'heart':
        s.max += 10;
        s.hp = Math.min(s.max, s.hp + 40);
        break;
      case 'bolt':
        s.damage += 6;
        break;
      case 'shield':
        s.shieldTime += 0.15;
        break;
      case 'star':
        s.extra += 15;
        break;
      case 'anchor':
        s.multiplier += 0.25;
        break;
    }
    next(s);
  }
  function score(s, n) {
    s.score += Math.round(n * s.multiplier);
  }
  function strike(s, amount, label) {
    s.enemy = Math.max(0, s.enemy - amount);
    emit(s, 'hit', s.x, label + ' −' + amount);
    if (!s.enemy) {
      s.sunk++;
      const bonus = s.kind === 2 ? 600 : 250;
      s.bonus = Math.round(s.multiplier * bonus);
      s.score += s.bonus;
      s.hp = Math.min(s.max, s.hp + 10);
      finish(s, true);
    }
  }
  function finish(s, won) {
    s.mode = won ? 'win' : 'loss';
    s.delay = 1.25;
    s.aim = null;
    s.block = 0;
    s.balls.length = 0;
    emit(s, 'sink', won ? s.x : 0.18);
  }
  function impact(s, b) {
    if (b.side === 1) {
      const offset = Math.abs(b.to - enemyX(s, s.time - (b.age - b.duration)));
      if (offset > 0.105) {
        s.streak = 0;
        emit(s, 'miss', b.to, 'Daneben!', '#ffffff');
        return;
      }
      s.hits++;
      s.streak++;
      s.bestStreak = Math.max(s.streak, s.bestStreak);
      const bull = offset <= 0.038;
      const combo = s.streak % 3 === 0;
      const amount = s.damage + (bull ? 15 + s.extra : 0) + (combo ? 18 : 0);
      score(s, (bull ? 100 : 60) * Math.min(5, s.streak));
      strike(s, amount, combo ? 'KOMBO!' : bull ? 'Volltreffer!' : 'Treffer');
    } else if (s.block > 0) {
      const counter = s.shieldTime - s.block <= 0.225;
      emit(s, 'block', 0.18, counter ? 'Konter!' : 'Geblockt!', '#83fffb');
      if (counter) {
        s.parries++;
        score(s, 100);
        strike(s, Math.ceil(s.damage * 0.75), 'Konter');
      }
    } else {
      s.hp = Math.max(0, s.hp - b.power);
      emit(s, 'hurt', 0.18, '−' + b.power, '#ffb49a');
      if (!s.hp) finish(s, false);
    }
  }
  function step(s, dt) {
    if (s.mode === 'win' || s.mode === 'loss') {
      s.delay = Math.max(0, s.delay - dt);
      if (!s.delay) {
        if (s.mode === 'win') {
          s.choices = loot(s);
          s.mode = 'loot';
        } else s.mode = 'over';
      }
      return;
    }
    if (s.mode !== 'fight') return;
    s.time += dt;
    s.x = enemyX(s, s.time);
    s.attack -= dt;
    for (const k of ['guardCD', 'block', 'cooldown']) s[k] = clamp(s[k] - dt, 0, 10);
    if (s.aim !== null) s.aim += dt;
    if (s.attack <= 0) {
      const c = crews[s.kind];
      const duration = Math.max(0.9, c.travel - 0.06 * s.lap);
      const power = c.power + 3 * s.lap;
      s.balls.push({ side: -1, from: s.x - 0.045, to: 0.18, age: 0, duration, power });
      // Goldkrone's second shot can be blocked together with the first.
      if (s.kind === 2)
        s.balls.push({ side: -1, from: s.x - 0.045, to: 0.18, age: -0.32, duration, power });
      emit(s, 'enemy', s.x);
      s.attack += Math.max(2.42, c.period - 0.18 * s.lap) + s.random() * 0.32;
    }
    const active = s.balls;
    s.balls = [];
    for (const b of active) {
      b.age += dt;
      if (b.age >= b.duration) impact(s, b);
      else s.balls.push(b);
      if (s.mode !== 'fight') break;
    }
  }
  return { create, next, startAim, target, onTarget, fire, guard, step, choose, perks, crews };
})();
if (typeof module !== 'undefined') module.exports = Kaperkurs;
