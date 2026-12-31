import { createHall, screen } from './arcade-scene.js';
import { arcadeSound } from './arcade-sound.js';

const clamp = THREE.MathUtils.clamp;
const radians = THREE.MathUtils.degToRad;
const degrees = THREE.MathUtils.radToDeg;
const pickBox = new THREE.Box3(new THREE.Vector3(-.85, .03, -.57), new THREE.Vector3(.85, 2.74, .67));

export function openArcade({ room, renderer, games, tr }) {
  const el = id => room.querySelector('#room-' + id);
  const canvas = renderer.domElement;
  const back = el('back'), audio = el('audio'), index = el('index'), list = el('games');
  const help = el('help'), target = el('target'), insert = el('insert'), token = el('drop');
  const monitor = el('screen'), external = el('external'), status = el('status');
  const expand = el('expand'), title = el('title'), resume = el('resume');
  const local = (en, turkish) => tr ? turkish : en;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(pointer: coarse)').matches;
  const events = new AbortController();
  const on = (node, type, handler) => node.addEventListener(type, handler, { signal: events.signal });
  const hall = createHall(games);
  const sound = arcadeSound();
  const camera = new THREE.PerspectiveCamera(65, 1, .045, 34);
  const caster = new THREE.Raycaster();
  const keys = new Set();
  let floor = { x: 0, y: 1.6, z: hall.entrance, yaw: 0, pitch: -.062, fov: 65 };
  let view = { ...floor };
  let selected, hovered, aimed, mode, drag, tween, frame, previous, coinTimer;
  let walking = 0, lastStep = 0, side = 1, screenWidth, screenHeight;
  const movementKeys = ['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
  let expanded = false;
  let running = null, playerWidth, playerHeight;

  on(room, 'close', () => {
    events.abort();
    clearTimeout(coinTimer);
    cancelAnimationFrame(frame);
    endGame();
    canvas.style.cursor = '';
    hall.dispose();
    sound.dispose();
  });

  index.querySelector('span').textContent = local('Games', 'Oyunlar');
  list.setAttribute('aria-label', local('Go to a cabinet', 'Makineye git'));
  list.replaceChildren(new Option(local('Choose a game', 'Oyun seç'), ''));
  list.options[0].disabled = true;
  for (const m of hall.machines) list.add(new Option(m.game.name, m.index));
  list.selectedIndex = 0;
  external.querySelector('span').textContent = local('New tab', 'Yeni sekme');
  external.title = local('Open game in a new tab', 'Oyunu yeni sekmede aç');
  external.setAttribute('aria-label', external.title);
  expand.title = local('Larger screen', 'Büyük ekran');
  expand.setAttribute('aria-label', expand.title);
  insert.lastElementChild.textContent = local('Insert coin', 'Jeton at');
  audio.hidden = !(window.AudioContext || window.webkitAudioContext);
  audio.title = local('Arcade sounds', 'Salon sesleri');
  audio.setAttribute('aria-label', audio.title);
  function audioIcon(enabled) {
    audio.setAttribute('aria-pressed', enabled);
    audio.firstElementChild.className = 'fas fa-volume-' + (enabled ? 'high' : 'xmark');
  }
  audioIcon(true);
  help.innerHTML = touch
    ? local('Drag to look · Tap the floor to walk or a cabinet to play', 'Bakmak için sürükle · Yürümek için yere, oynamak için makineye dokun')
    : '<span><kbd>W A S D</kbd>' + local('Move', 'Yürü') + '</span><span>' +
      local('Drag to look', 'Bakmak için sürükle') + '</span><span>' +
      local('Click a cabinet', 'Makineye tıkla') + '</span>';

  function endGame() {
    running = null;
    monitor.hidden = true;
    monitor.replaceChildren();
    hall.dock(null);
  }

  function switchMode(next) {
    mode = next;
    keys.clear();
    drag = hovered = aimed = null;
    canvas.style.cursor = '';
    help.hidden = index.hidden = next !== 'floor';
    insert.hidden = next !== 'ready';
    token.hidden = next !== 'coin';
    const playing = next === 'play';
    expand.hidden = external.hidden = title.hidden = !playing;
    resume.hidden = !running || next !== 'floor';
    monitor.hidden = !running;
    monitor.inert = !playing;
    monitor.classList.toggle('docked', !playing);
    monitor.style.transform = '';
    hall.dock(playing ? null : running);
    if (running && !playing) {
      monitor.style.top = monitor.style.left = '0px';
      resume.lastElementChild.textContent = local('Resume', 'Devam et') + ' · ' + running.game.name;
    }
    target.hidden = true;
    status.textContent = '';
    if (next === 'ready' && running) {
      status.textContent = local('Inserting a coin will close ' + running.game.name + '.',
        'Jeton atarsan ' + running.game.name + ' kapanacak.');
    }
    back.querySelector('span').textContent = next === 'floor' ? local('Exit', 'Çıkış') : local('Back to hall', 'Salona dön');
    sound.inGame(next === 'play');
  }

  function cast(x, y) {
    caster.setFromCamera({ x: x / screenWidth * 2 - 1, y: 1 - y / screenHeight * 2 }, camera);
    const hit = new THREE.Vector3();
    let nearest = Infinity, machine;
    for (const m of hall.machines) {
      const ray = caster.ray.clone().applyMatrix4(m.inverse);
      if (ray.intersectBox(pickBox, hit)) {
        const distance = ray.origin.distanceTo(hit);
        if (distance < nearest) {
          nearest = distance;
          machine = m;
        }
      }
    }
    return machine;
  }

  function hint() {
    const m = hovered || aimed;
    help.hidden = !!m;
    target.hidden = !m;
    canvas.style.cursor = hovered ? 'pointer' : '';
    if (m) target.textContent = (touch ? '' : '[E]  ') + m.game.name +
      (m === running ? local(' · Resume', ' · Devam et') : '  →');
  }

  // Fit the actual front of the 3D cabinet to the viewport. The live iframe
  // occupies the same projected rectangle as the attract screen.
  function cabinetView(playing) {
    const a = camera.aspect;
    const fov = Math.max(playing ? 26 : 58, degrees(2 * Math.atan(.36 / a)));
    const margin = screenHeight <= 500 ? 51 : 66;
    const portion = Math.min(screenHeight > 760 ? .69 : .73, Math.max(.4, 1 - 2 * margin / screenHeight));
    const halfHeight = playing
      ? Math.max(screen.width / (a * 1.84), screen.height / (2 * portion))
      : Math.max(1.62, 1.02 / a);
    const distance = halfHeight / Math.tan(radians(fov) / 2);
    const [x, y, z] = selected.point(0, playing ? screen.y : 1.47, screen.z + distance);
    return { x, y, z, fov, pitch: 0, yaw: selected.yaw };
  }

  function project(u, v, d) {
    const p = new THREE.Vector3(...selected.point(u, v, d)).project(camera);
    return [(p.x + 1) * screenWidth / 2, (1 - p.y) * screenHeight / 2];
  }

  function placeControls() {
    if (mode === 'ready' || mode === 'coin') {
      for (const node of [insert, token]) {
        const [x, y] = project(node === token ? -.105 : 0, .66, .48);
        node.style.left = x + 'px';
        node.style.top = y + 'px';
      }
    }
    if (mode !== 'play') return;
    const [left, top] = project(-screen.width / 2, screen.y + screen.height / 2, screen.z);
    const game = selected.game;
    const unity = game.url.startsWith('https://itch.io/embed-upload/');
    const edge = screenHeight <= 500 || screenWidth <= 600 ? 52 : 66;
    const w = Math.round(screenWidth - (expanded ? 24 : 2 * left));
    const portrait = screenWidth < screenHeight;
    let h = Math.round(screenHeight - 2 * top);
    if (expanded) h = screenHeight - edge - 12;
    else if (!unity && portrait) h = Math.round(screenHeight * .73);
    playerWidth = w;
    playerHeight = h;
    Object.assign(monitor.style, {
      left: (screenWidth - w) / 2 + 'px', top: (expanded ? edge : (screenHeight - h) / 2) + 'px',
      width: w + 'px', height: h + 'px'
    });
    title.hidden = expanded || portrait || screenHeight < 600;
    expand.setAttribute('aria-pressed', expanded);
    expand.firstElementChild.className = 'fas fa-' + (expanded ? 'compress' : 'expand');
    // Unity desktop templates use a fixed 960px canvas plus a footer and itch toolbar.
    const tall = ['stick-slasher', 'mystiCloned', 'timeloop-traffic'].includes(game.id);
    const scale = unity ? Math.min(w / 970, h / (tall ? 680 : 620), 1.6) : 1;
    Object.assign(monitor.firstChild.style, {
      width: w / scale + 'px', height: h / scale + 'px', transform: 'scale(' + scale + ')'
    });
  }

  function render(bob = 0) {
    camera.position.set(view.x, view.y + bob, view.z);
    camera.rotation.set(view.pitch, view.yaw, 0, 'YXZ');
    camera.fov = view.fov;
    camera.updateProjectionMatrix();
    renderer.render(hall.scene, camera);
    if (running && mode !== 'play') {
      monitor.style.transform = hall.screenTransform(camera, screenWidth, screenHeight, playerWidth, playerHeight);
    }
    if (tween) return;
    if (mode === 'floor') {
      aimed = cast(screenWidth / 2, screenHeight / 2);
      hint();
    } else placeControls();
  }

  function resize() {
    screenWidth = room.clientWidth;
    screenHeight = room.clientHeight;
    if (!screenWidth || !screenHeight) return;
    camera.aspect = screenWidth / screenHeight;
    const ratio = Math.min(devicePixelRatio, touch ? 1.15 : 1.4, Math.sqrt(1600000 / (screenWidth * screenHeight)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(screenWidth, screenHeight);
    floor.fov = clamp(73 - 7 * camera.aspect, 55, 80);
    if (tween) finishTween();
    view = mode === 'floor' ? { ...floor } : cabinetView(mode === 'play');
    render();
  }

  function step(length) {
    walking += length;
    if (walking - lastStep > .72) {
      sound.step((side *= -1) * .2);
      lastStep = walking;
    }
    return reduced ? 0 : Math.sin(walking * 8.72) * .018;
  }

  function walk(x, z) {
    return { ...floor, x: clamp(x, -hall.aisle, hall.aisle), z: clamp(z, hall.backLimit, hall.entrance + .27) };
  }

  function requestFrame() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function tick(now) {
    frame = null;
    const dt = Math.min((now - previous) / 1000 || 0, .06);
    previous = now;
    if (tween) {
      const { from, to, start, duration, walkingTo } = tween;
      const t = Math.min(1, (now - start) / duration);
      if (t >= 1) {
        finishTween();
        return;
      }
      const k = t*t*(3 - 2*t);
      const x = view.x, z = view.z;
      for (const key in from) view[key] = from[key] + (to[key] - from[key]) * k;
      render(walkingTo ? step(Math.hypot(view.x - x, view.z - z)) : 0);
      requestFrame();
    } else if (keys.size && mode === 'floor') {
      const key = code => keys.has(code) ? 1 : 0;
      const forward = Math.max(key('KeyW'), key('ArrowUp')) - Math.max(key('KeyS'), key('ArrowDown'));
      const right = key('KeyD') - key('KeyA');
      const length = dt * 3.1 / Math.max(1, Math.hypot(forward, right));
      floor.yaw += (key('ArrowLeft') - key('ArrowRight')) * dt * 1.86;
      const s = Math.sin(floor.yaw), c = Math.cos(floor.yaw);
      floor = walk(floor.x + (right*c - forward*s)*length, floor.z - (forward*c + right*s)*length);
      const distance = Math.hypot(view.x - floor.x, view.z - floor.z);
      view = { ...floor };
      render(distance ? step(distance) : 0);
      requestFrame();
    } else if (mode === 'floor') render();
  }

  function travel(to, duration, done, walkingTo = true) {
    const yaw = to.yaw - view.yaw;
    const from = { ...view, yaw: to.yaw - Math.atan2(Math.sin(yaw), Math.cos(yaw)) };
    keys.clear();
    target.hidden = help.hidden = true;
    tween = { from, to, start: performance.now(), duration, done, walkingTo };
    if (reduced) finishTween();
    else requestFrame();
  }

  function finishTween() {
    const { to, done } = tween;
    tween = null;
    view = { ...to };
    done();
    render();
  }

  function approach(m) {
    if (!m || tween || mode !== 'floor') return;
    selected = m;
    sound.button();
    switchMode('approach');
    const destination = cabinetView(m === running);
    travel(destination, 440 + Math.hypot(destination.x - view.x, destination.z - view.z) * 83, () => {
      if (m === running) return play();
      switchMode('ready');
      insert.setAttribute('aria-label', m.game.name + ' · ' + insert.lastElementChild.textContent);
      insert.focus({ preventScroll: true });
    });
  }

  function play() {
    const returning = running === selected;
    running = selected;
    switchMode('play');
    if (returning) {
      monitor.firstChild.focus({ preventScroll: true });
      return;
    }
    const game = selected.game;
    expanded = false;
    title.textContent = game.name;
    title.style.setProperty('--light', selected.light);
    external.href = game.itch && game.itch !== '#' ? game.itch : game.url;
    monitor.style.setProperty('--light', selected.light);
    const iframe = document.createElement('iframe');
    iframe.title = game.name;
    iframe.allow = 'autoplay; fullscreen; gamepad';
    status.textContent = local('Loading ', 'Yükleniyor · ') + game.name + '…';
    iframe.addEventListener('load', () => {
      if (mode === 'play' && monitor.contains(iframe)) status.textContent = '';
    }, { once: true });
    iframe.src = game.url;
    monitor.replaceChildren(iframe);
    iframe.focus({ preventScroll: true });
  }

  function pay() {
    if (mode !== 'ready') return;
    // Only a new credit or leaving the arcade releases the previous Unity build.
    if (running) {
      endGame();
      render();
    }
    switchMode('coin');
    sound.coin();
    coinTimer = setTimeout(() => travel(cabinetView(true), 550, play, false), reduced ? 0 : 480);
  }

  function leave() {
    if (mode === 'floor') {
      room.close();
      return;
    }
    if (mode === 'return') return;
    clearTimeout(coinTimer);
    back.focus({ preventScroll: true });
    sound.button();
    switchMode('return');
    render();
    travel(floor, 620, () => {
      switchMode('floor');
      back.focus({ preventScroll: true });
    });
  }

  on(back, 'click', leave);
  on(room, 'cancel', e => { e.preventDefault(); leave(); });
  on(audio, 'click', () => audioIcon(sound.toggle()));
  on(expand, 'click', () => {
    expanded = !expanded;
    placeControls();
    monitor.firstChild.focus({ preventScroll: true });
  });
  on(insert, 'click', pay);
  on(resume, 'click', () => approach(running));
  on(target, 'click', () => approach(hovered || aimed));
  on(list, 'change', () => {
    const machine = hall.machines[Number(list.value)];
    list.selectedIndex = 0;
    approach(machine);
  });
  on(canvas, 'pointerdown', e => {
    if (mode !== 'floor' || tween || e.button !== 0 || !e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, yaw: floor.yaw, pitch: floor.pitch };
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });
  on(canvas, 'pointermove', e => {
    if (mode !== 'floor' || tween || !e.isPrimary) return;
    if (!drag) {
      const hit = cast(e.clientX, e.clientY);
      if (hit === hovered) return;
      hovered = hit;
      hint();
      return;
    }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true;
    hovered = null;
    floor.yaw = drag.yaw - dx * .005;
    floor.pitch = clamp(drag.pitch - dy * .003, -.68, .45);
    view = { ...floor };
    requestFrame();
  });
  on(canvas, 'pointercancel', () => { drag = null; });
  on(canvas, 'pointerup', e => {
    if (!drag || !e.isPrimary) return;
    const moved = drag.moved;
    drag = null;
    if (moved || tween) return;
    const m = cast(e.clientX, e.clientY);
    if (m) return approach(m);
    const hit = caster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0), 0), new THREE.Vector3());
    if (!hit) return;
    const destination = walk(hit.x, hit.z);
    travel(destination, 250 + Math.hypot(destination.x - view.x, destination.z - view.z) * 140, () => {
      floor = destination;
    });
  });
  on(window, 'keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.target === list) return;
    sound.unlock();
    if (mode === 'play' || tween) return;
    if (mode === 'floor' && movementKeys.includes(e.code)) {
      e.preventDefault();
      hovered = null;
      keys.add(e.code);
      requestFrame();
    } else if (e.code === 'KeyE' && !e.repeat) {
      if (mode === 'ready') pay();
      else if (mode === 'floor') approach(hovered || aimed);
    }
  });
  on(window, 'keyup', e => keys.delete(e.code));
  on(room, 'pointerdown', sound.unlock);
  on(window, 'blur', () => { drag = null; keys.clear(); });
  on(window, 'resize', resize);
  on(document, 'visibilitychange', () => {
    sound.mix();
    if (!document.hidden && tween) requestFrame();
  });
  switchMode('floor');
  resize();
  sound.unlock();
}
