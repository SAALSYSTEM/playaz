'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const E = Kaperkurs;
  const panel = $('dialog');
  const bay = new Image(),
    fleet = new Image();
  bay.src = 'bucht.webp';
  fleet.src = 'flotte.webp';
  const read = (key) => {
    try {
      return localStorage.getItem('kaperkurs.v1.' + key);
    } catch {
      return null;
    }
  };
  const save = (key, n) => {
    try {
      localStorage.setItem('kaperkurs.v1.' + key, String(n));
    } catch {}
  };
  let best = Math.max(0, Number(read('best')) || 0);
  let initialBest = best;
  let sound = read('sound') !== 'off';
  let ctx,
    scene,
    s = E.create(),
    last = 0,
    aiming = null,
    frozen = false;
  const fmt = new Intl.NumberFormat('de-DE');
  function text(id, value) {
    const node = $(id);
    if (node.textContent !== String(value)) node.textContent = value;
  }
  function audioOn() {
    if (!sound) return;
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      ctx ||= new Context();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    } catch {
      ctx = null;
    }
  }
  function tone(start, end, duration, vol = 0.09, type = 'sine', offset = 0) {
    if (!sound || !ctx) return;
    const osc = ctx.createOscillator(),
      amp = ctx.createGain(),
      now = ctx.currentTime + offset;
    osc.type = type;
    osc.frequency.setValueAtTime(start, now);
    osc.frequency.exponentialRampToValueAtTime(end, now + duration);
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(vol, now + 0.009);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }
  function effect(type) {
    switch (type) {
      case 'fire':
      case 'enemy':
        tone(165, 32, 0.39, 0.2, 'triangle');
        tone(91, 37, 0.22, 0.07, 'sawtooth');
        break;
      case 'miss':
        tone(480, 95, 0.29);
        break;
      case 'guard':
        tone(280, 690, 0.22);
        break;
      case 'block':
        tone(635, 1330, 0.3);
        tone(990, 1250, 0.19, 0.09, 'sine', 0.09);
        break;
      case 'hurt':
        tone(110, 25, 0.5, 0.13, 'sawtooth');
        break;
      case 'hit':
        tone(125, 40, 0.34, 0.15, 'triangle');
        tone(510, 760, 0.17);
        break;
      case 'sink':
        tone(97, 29, 0.86, 0.24, 'triangle');
        break;
      case 'win':
        [392, 494, 587, 784].forEach((n, i) => tone(n, n, 0.32, 0.115, 'triangle', i * 0.086));
        break;
      case 'loss':
        [294, 247, 196, 147].forEach((n, i) => tone(n, n, 0.5, 0.1, 'triangle', i * 0.16));
        break;
      default:
        tone(440, 650, 0.15);
    }
  }
  function soundUI() {
    $('soundBtn')
      .querySelector('use')
      .setAttribute('href', sound ? '#sound' : '#mute');
    $('soundBtn').setAttribute('aria-label', sound ? 'Ton ausschalten' : 'Ton einschalten');
  }
  function toggle() {
    sound = !sound;
    save('sound', sound ? 'on' : 'off');
    soundUI();
    audioOn();
    effect('tap');
  }
  function action(label, fn, style = 'plain', icon = '', sub = '') {
    const b = document.createElement('button');
    b.className = style;
    if (icon) b.innerHTML = '<svg aria-hidden="true"><use href="#' + icon + '"/></svg>';
    if (sub) b.innerHTML += '<span><b>' + label + '</b><small>' + sub + '</small></span>';
    else b.append(label);
    b.onclick = () => {
      audioOn();
      effect('tap');
      fn();
    };
    $('actions').append(b);
  }
  function show(eyebrow, title, body) {
    cancelAim();
    text('eyebrow', eyebrow);
    text('heading', title);
    $('body').innerHTML = body;
    $('actions').replaceChildren();
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
  }
  function close() {
    panel.close();
    last = performance.now();
  }
  const instructions =
    '<p><strong>1 · Zielen.</strong> Halte Feuer oder die Spielfläche gedrückt. Lass los, wenn das Fadenkreuz am gegnerischen Rumpf golden wird. Beachte die Bewegung des Schiffs.</p>' +
    '<p><strong>2 · Abwehren.</strong> Tippe kurz vor dem Einschlag auf Schild. Ein perfekter Block wirft Schaden zurück.</p>' +
    '<p><strong>3 · Beute.</strong> Jeder dritte Treffer in Folge zählt extra. Wähle nach jedem Sieg eine Verbesserung für die laufende Fahrt.</p>' +
    '<p>Tastatur · Leertaste für Feuer, F für Schild, Esc für Pause.</p>';
  function help() {
    show('Kaperkurs', 'So spielst du', instructions);
    action('Verstanden', frozen ? pauseMenu : close, 'gold');
  }
  function pauseMenu() {
    if (s.mode !== 'fight') return;
    frozen = true;
    show('Duell ' + s.round, 'Pause', 'Deine Fahrt wartet auf dich.');
    action('Weiter', resume, 'gold', 'play');
    action('Spielanleitung', help);
    action(sound ? 'Ton ausschalten' : 'Ton einschalten', () => {
      toggle();
      pauseMenu();
    });
    action('Fahrt beenden', () => {
      show(
        'Kaperkurs',
        'Fahrt beenden?',
        'Deine Verbesserungen gehen verloren. Dein Rekord bleibt erhalten.',
      );
      action('Weiterspielen', resume, 'gold');
      action('Zum Hafen', home);
    });
  }
  function resume() {
    frozen = false;
    close();
  }
  function remember() {
    if (s.score > best) {
      best = s.score;
      save('best', best);
    }
    text('record', fmt.format(best));
  }
  function home() {
    remember();
    frozen = false;
    close();
    scene.clear();
    s = E.create();
    $('game').dataset.mode = 'menu';
    $('home').hidden = false;
    $('hud').hidden = true;
  }
  function battle(perk) {
    audioOn();
    close();
    frozen = false;
    scene.clear();
    if (perk) E.choose(s, perk);
    else {
      initialBest = best;
      s = E.create();
      E.next(s);
    }
    $('game').dataset.mode = 'fight';
    $('home').hidden = true;
    $('hud').hidden = false;
    text('foe', s.name);
    text('level', s.round);
    effect('tap');
    hud();
  }
  function outcome() {
    const record = s.score > initialBest;
    remember();
    if (s.mode === 'loot') {
      effect('win');
      show(
        'Duell ' + s.round + ' gewonnen',
        s.kind === 2 ? 'Boss besiegt!' : 'Beute wählen',
        '<strong>+' +
          fmt.format(s.bonus) +
          ' Punkte</strong> für ' +
          s.name +
          ' · ' +
          s.hp +
          ' / ' +
          s.max +
          ' Leben<br>Als Nächstes kommt ' +
          E.crews[s.round % 3].name +
          '.',
      );
      for (const k of s.choices) action(E.perks[k][0], () => battle(k), 'pick', k, E.perks[k][1]);
    } else {
      effect('loss');
      show(
        record ? 'Neuer Rekord!' : 'Schiff gesunken',
        fmt.format(s.score) + ' Punkte',
        'Versenkte Schiffe <strong>' +
          s.sunk +
          '</strong><br>Treffer <strong>' +
          s.hits +
          ' / ' +
          s.shots +
          '</strong> · Beste Serie <strong>' +
          s.bestStreak +
          '</strong><br>Konter <strong>' +
          s.parries +
          '</strong> · Rekord <strong>' +
          fmt.format(Math.max(best, s.score)) +
          '</strong>',
      );
      action('Nochmal', () => battle(), 'gold', 'play');
      action('Zum Hafen', home);
    }
  }
  function hud() {
    text('hp', s.hp);
    text('foeHp', s.enemy);
    text('points', fmt.format(s.score));
    $('hpBar').style.width = (s.hp / s.max) * 100 + '%';
    $('foeBar').style.width = (s.enemy / s.enemyMax) * 100 + '%';
    const incoming = s.balls.find((b) => b.side < 0);
    const left = incoming ? incoming.duration - incoming.age : Infinity;
    const warn = left <= s.shieldTime - 0.045 && !s.guardCD;
    $('guard').classList.toggle('warn', warn);
    $('guard').classList.toggle('cool', s.guardCD > 0 && !s.block);
    $('fire').classList.toggle('down', s.aim !== null);
    $('fire').classList.toggle('cool', s.cooldown > 0);
    $('hint').classList.toggle('danger', warn);
    const guardLabel = s.block
      ? 'Aktiv'
      : s.guardCD > 0
        ? s.guardCD.toFixed(1).replace('.', ',') + ' s'
        : 'Schild';
    const fireLabel = s.aim !== null ? 'Loslassen' : s.cooldown > 0 ? 'Lädt …' : 'Feuer';
    const hint = warn
      ? 'Jetzt Schild drücken!'
      : s.block
        ? 'Schild aktiv'
        : incoming
          ? 'Einschlag in ' + left.toFixed(1).replace('.', ',') + ' s'
          : s.aim !== null
            ? 'Bei Gold loslassen!'
            : s.round === 1 && !s.hits
              ? 'Feuer halten · zum Schuss loslassen'
              : s.kind === 2 && s.time < 1.6
                ? 'Boss feuert doppelt!'
                : s.streak
                  ? 'Trefferserie ×' + s.streak + '  ·  ' + (3 - (s.streak % 3)) + ' bis zur Kombo'
                  : 'Halte Feuer zum Zielen';
    text('hint', hint);
    for (const [id, value] of [
      ['guard', guardLabel],
      ['fire', fireLabel],
    ]) {
      const label = $(id).querySelector('span');
      if (label.textContent !== value) label.textContent = value;
    }
  }
  function cancelAim() {
    s.aim = null;
    aiming = null;
  }
  function active() {
    return s.mode === 'fight' && !frozen && !panel.open;
  }
  function begin(id) {
    if (!active() || aiming !== null) return;
    // A held press during reload begins aiming as soon as the ship is ready.
    aiming = id;
    E.startAim(s);
  }
  function release(id) {
    if (id === aiming && active()) {
      E.fire(s);
      aiming = null;
    }
  }
  for (const node of [$('fire'), $('sea')]) {
    node.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !active()) return;
      e.preventDefault();
      begin(e.pointerId);
      if (aiming === e.pointerId) node.setPointerCapture(e.pointerId);
    });
    node.addEventListener('pointerup', (e) => release(e.pointerId));
    node.addEventListener('lostpointercapture', (e) => {
      if (aiming === e.pointerId) cancelAim();
    });
    node.addEventListener('pointercancel', (e) => {
      if (aiming === e.pointerId) cancelAim();
    });
  }
  $('guard').onpointerdown = (e) => {
    if (active() && e.button === 0) {
      e.preventDefault();
      E.guard(s);
    }
  };
  $('guard').onclick = (e) => {
    if (active() && e.detail === 0) E.guard(s);
  };
  $('game').oncontextmenu = (e) => e.preventDefault();
  $('go').onclick = () => battle();
  $('soundBtn').onclick = toggle;
  $('help').onclick = help;
  $('pauseBtn').onclick = pauseMenu;
  panel.oncancel = (e) => {
    e.preventDefault();
    if (frozen) resume();
    else if (s.mode === 'menu') close();
  };
  window.addEventListener('keydown', (e) => {
    if (!active() || e.altKey || e.ctrlKey || e.metaKey) return;
    if (!['Space', 'KeyF', 'Escape', 'KeyP'].includes(e.code)) return;
    e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'Space') begin('space');
    else if (e.code === 'KeyF') E.guard(s);
    else pauseMenu();
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') release('space');
  });
  function away() {
    if (active()) pauseMenu();
  }
  window.addEventListener('blur', away);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) away();
  });
  window.addEventListener('pagehide', remember);
  function frame(now) {
    const dt = Math.max(0, Math.min(0.09, (now - last) / 1000));
    last = now;
    if (!frozen && !panel.open) {
      const before = s.mode;
      if (before !== 'menu') {
        // Small bounded steps keep impact and shield timing stable on slow displays.
        const count = Math.ceil(dt * 120);
        for (let i = 0; i < count; i++) {
          E.step(s, dt / count);
          if (aiming !== null && s.aim === null) E.startAim(s);
        }
        for (const e of s.events) {
          scene.event(e);
          effect(e.type);
        }
        s.events.length = 0;
        if (!active()) aiming = null;
        hud();
      }
      scene.draw(s, dt);
      if (before !== s.mode && ['over', 'loot'].includes(s.mode)) outcome();
    }
    requestAnimationFrame(frame);
  }
  soundUI();
  remember();
  Promise.all([bay.decode(), fleet.decode()])
    .then(() => {
      scene = seaScene($('sea'), bay, fleet);
      window.addEventListener('resize', () => {
        scene.resize();
        scene.draw(s, 0);
      });
      $('go').disabled = false;
      $('go').querySelector('span').textContent = 'Ablegen';
      requestAnimationFrame(frame);
    })
    .catch(() => {
      show('Kaperkurs', 'Bilder fehlen', 'Die Bucht oder die Flotte konnte nicht geladen werden.');
      action('Neu laden', () => location.reload(), 'gold');
    });
})();
