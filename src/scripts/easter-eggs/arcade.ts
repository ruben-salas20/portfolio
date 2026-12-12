/**
 * Minijuego arcade «AGENT OPS»: Rubén defiende producción dirigiendo agentes
 * Clawd contra oleadas de bugs, carteles 404 y jefes OOM (6 GB VRAM).
 * Construido con los sprites de src/scripts/sprites.ts y audio 8-bit por Web Audio.
 */
import {
  bug,
  clawd,
  ruben,
  RUBEN_PX,
  signs,
  spark,
  toSvg,
  wall,
  type Grid,
} from '../sprites';
import { eggCopy } from './i18n';
import { beep, burstTokens, isMuted, playChime, setMuted, unlockSecret } from './secrets';

const BEST_KEY = 'rs_arcade_best_v1';

type Side = -1 | 1;
type ThreatKind = 'bug' | 'sign' | 'oom';

interface Threat {
  id: number;
  kind: ThreatKind;
  side: Side;
  x: number;
  speed: number;
  hp: number;
  points: number;
  targetedBy: number | null;
  el: HTMLElement;
  svgWrap: HTMLElement;
  frameIdx: number;
}

interface Runner {
  id: number;
  side: Side;
  x: number;
  state: 'out' | 'back';
  targetId: number | null;
  el: HTMLElement;
  svgWrap: HTMLElement;
  tag: HTMLElement;
}

let active = false;
let backdrop: HTMLElement | null = null;
let teardown: (() => void) | null = null;

function readBest(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY) ?? 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score: number) {
  try {
    localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Sin almacenamiento.
  }
}

function makeEntity(parent: HTMLElement, grid: Grid, px: number, tagText?: string, power = false) {
  const el = document.createElement('div');
  el.className = 'ee-arcade-entity';
  const svgWrap = document.createElement('div');
  svgWrap.innerHTML = toSvg(grid, px);
  el.append(svgWrap);
  let tag: HTMLElement | null = null;
  if (tagText) {
    tag = document.createElement('span');
    tag.className = power ? 'ee-arcade-tag power' : 'ee-arcade-tag';
    tag.textContent = tagText;
    el.append(tag);
  }
  parent.append(el);
  return { el, svgWrap, tag };
}

export function isArcadeActive() {
  return active;
}

export function startArcade() {
  if (active) return;
  active = true;
  unlockSecret('arcade');

  const c = eggCopy().arcade;
  backdrop = document.createElement('div');
  backdrop.className = 'ee-arcade-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', c.title);

  const modal = document.createElement('div');
  modal.className = 'ee-arcade';

  // Cabecera con marcadores.
  const head = document.createElement('div');
  head.className = 'ee-arcade-head';

  const stats = document.createElement('div');
  stats.className = 'ee-arcade-stats';
  stats.innerHTML = `
    <span>${c.score}: <strong data-score>0</strong></span>
    <span>${c.best}: <strong data-best>${readBest()}</strong></span>
    <span>${c.wave}: <strong data-wave>1</strong></span>
    <span>${c.agentsReady}: <strong data-agents>3/3</strong></span>
    <span>${c.uptime}: <strong data-lives>♥♥♥</strong></span>
  `;

  const actions = document.createElement('div');
  actions.className = 'ee-hud-group';
  const muteBtn = document.createElement('button');
  muteBtn.type = 'button';
  muteBtn.className = 'ee-btn';
  const syncMute = () => {
    muteBtn.textContent = isMuted() ? '🔇' : '🔊';
    muteBtn.setAttribute('aria-label', isMuted() ? c.unmute : c.mute);
  };
  syncMute();

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'ee-btn';
  closeBtn.textContent = `${c.close} (Esc)`;

  actions.append(muteBtn, closeBtn);
  head.append(stats, actions);

  // Arena de juego.
  const arena = document.createElement('div');
  arena.className = 'ee-arcade-arena';

  const floor = document.createElement('div');
  floor.className = 'ee-arcade-floor';

  const server = document.createElement('div');
  server.className = 'ee-arcade-server';
  server.textContent = c.serverLabel;

  const aimLabel = document.createElement('div');
  aimLabel.className = 'ee-arcade-aim';

  const overlay = document.createElement('div');
  overlay.className = 'ee-arcade-overlay';
  const ovTitle = document.createElement('h2');
  ovTitle.textContent = c.title;
  const ovText = document.createElement('p');
  ovText.textContent = c.subtitle;
  const startBtn = document.createElement('button');
  startBtn.type = 'button';
  startBtn.className = 'ee-btn active';
  startBtn.textContent = c.start;
  overlay.append(ovTitle, ovText, startBtn);

  arena.append(floor, server, aimLabel, overlay);

  const foot = document.createElement('div');
  foot.className = 'ee-arcade-foot';
  foot.textContent = c.controls;

  modal.append(head, arena, foot);
  backdrop.append(modal);
  document.body.append(backdrop);

  const scoreEl = stats.querySelector<HTMLElement>('[data-score]')!;
  const bestEl = stats.querySelector<HTMLElement>('[data-best]')!;
  const waveEl = stats.querySelector<HTMLElement>('[data-wave]')!;
  const agentsEl = stats.querySelector<HTMLElement>('[data-agents]')!;
  const livesEl = stats.querySelector<HTMLElement>('[data-lives]')!;

  // Sprite de Rubén en el centro defendiendo PROD.
  const rubenEnt = makeEntity(arena, ruben.stand, RUBEN_PX);
  rubenEnt.el.classList.add('sprite-ruben');

  let running = false;
  let score = 0;
  let best = readBest();
  let fixedTotal = 0;
  let wave = 1;
  let lives = 3;
  let maxAgents = 3;
  let boostUntil = 0;
  let aim: Side = 1;
  let pointUntil = 0;
  let nextId = 1;
  let threats: Threat[] = [];
  let runners: Runner[] = [];
  let raf = 0;
  let last = 0;
  let nextSpawn = 0;

  const arenaWidth = () => Math.max(300, arena.clientWidth);
  const centerX = () => arenaWidth() / 2;

  function renderHud() {
    scoreEl.textContent = String(score);
    bestEl.textContent = String(best);
    waveEl.textContent = String(wave);
    const available = Math.max(0, maxAgents - runners.length);
    agentsEl.textContent = `${available}/${maxAgents}`;
    livesEl.textContent = '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, 3 - lives));
    aimLabel.textContent = aim < 0 ? '◀ CLAWD' : 'CLAWD ▶';
  }

  function positionRuben(pointing: boolean) {
    const x = Math.round(centerX() - 18);
    rubenEnt.svgWrap.innerHTML = toSvg(pointing ? ruben.point : ruben.stand, RUBEN_PX, aim < 0);
    rubenEnt.el.style.transform = `translate(${x}px, -22px)`;
  }

  function clearEntities() {
    threats.forEach((t) => t.el.remove());
    runners.forEach((r) => r.el.remove());
    threats = [];
    runners = [];
  }

  function flashSpark(x: number, text?: string, power = false) {
    const sp = makeEntity(arena, spark.a, 3, text, power);
    sp.el.style.transform = `translate(${Math.round(x)}px, -16px)`;
    setTimeout(() => {
      sp.svgWrap.innerHTML = toSvg(spark.b, 3);
    }, 110);
    setTimeout(() => sp.el.remove(), 420);
  }

  function spawnThreat() {
    const side: Side = Math.random() < 0.5 ? -1 : 1;
    const roll = Math.random();
    let kind: ThreatKind = 'bug';
    if (wave >= 2 && roll > 0.78) kind = 'oom';
    else if (roll > 0.48) kind = 'sign';

    const grid = kind === 'bug' ? bug.a : kind === 'sign' ? signs.broken : wall.broken;
    const tag =
      kind === 'bug' ? c.calloutBug : kind === 'sign' ? c.callout404 : c.calloutOom;
    const px = kind === 'oom' ? 3 : 2.5;
    const ent = makeEntity(arena, grid, px, tag);

    const startX = side < 0 ? -28 : arenaWidth() + 4;
    const baseSpeed = kind === 'bug' ? 62 : kind === 'sign' ? 46 : 33;
    const speed = baseSpeed + (wave - 1) * 7 + Math.random() * 12;

    threats.push({
      id: nextId++,
      kind,
      side,
      x: startX,
      speed,
      hp: kind === 'oom' ? 2 : 1,
      points: kind === 'oom' ? 80 : kind === 'sign' ? 35 : 25,
      targetedBy: null,
      el: ent.el,
      svgWrap: ent.svgWrap,
      frameIdx: 0,
    });
  }

  function dispatch(side: Side) {
    if (!running) return;
    aim = side;
    if (runners.length >= maxAgents) {
      beep(190, 0.06);
      renderHud();
      return;
    }

    // Busca el fallo más cercano sin agente asignado en ese lado (o en el otro si no hay).
    const pickTarget = (s: Side) =>
      threats
        .filter((t) => t.side === s && t.targetedBy === null)
        .sort((a, b) => Math.abs(a.x - centerX()) - Math.abs(b.x - centerX()))[0] ??
      threats
        .filter((t) => t.side === s)
        .sort((a, b) => Math.abs(a.x - centerX()) - Math.abs(b.x - centerX()))[0];

    const target = pickTarget(side);
    const id = nextId++;
    const ent = makeEntity(arena, clawd.stand, 2.5, c.calloutGo);
    const runner: Runner = {
      id,
      side,
      x: centerX() + side * 14,
      state: 'out',
      targetId: target ? target.id : null,
      el: ent.el,
      svgWrap: ent.svgWrap,
      tag: ent.tag!,
    };
    if (target && target.targetedBy === null) target.targetedBy = id;
    runners.push(runner);
    pointUntil = performance.now() + 280;
    beep(520, 0.05);
    renderHud();
  }

  function endGame() {
    running = false;
    cancelAnimationFrame(raf);
    let isNew = false;
    if (score > best) {
      best = score;
      saveBest(best);
      isNew = true;
      burstTokens();
    }
    renderHud();
    ovTitle.textContent = isNew ? `${c.gameOver} · ${c.newBest}` : c.gameOver;
    ovText.textContent = c.finalStat(score, fixedTotal);
    startBtn.textContent = c.retry;
    overlay.hidden = false;
    beep(240, 0.14);
    setTimeout(() => beep(170, 0.22), 140);
  }

  function beginShift() {
    clearEntities();
    score = 0;
    fixedTotal = 0;
    wave = 1;
    lives = 3;
    maxAgents = 3;
    boostUntil = 0;
    aim = 1;
    running = true;
    overlay.hidden = true;
    last = performance.now();
    nextSpawn = last + 400;
    renderHud();
    playChime();
    spawnThreat();
    raf = requestAnimationFrame(loop);
  }

  function loop(now: number) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (now >= nextSpawn) {
      spawnThreat();
      const interval = Math.max(680, 1950 - (wave - 1) * 165);
      nextSpawn = now + interval + Math.random() * 450;
    }

    const cx = centerX();
    const boost = now < boostUntil ? 1.55 : 1;
    const runnerSpeed = 240 * boost;

    // Avanza amenazas hacia el servidor central.
    for (let i = threats.length - 1; i >= 0; i--) {
      const t = threats[i];
      t.x += (t.side < 0 ? 1 : -1) * t.speed * dt;
      if (t.kind === 'bug') {
        const step = Math.floor(now / 150) % 2;
        if (step !== t.frameIdx) {
          t.frameIdx = step;
          t.svgWrap.innerHTML = toSvg(step ? bug.b : bug.a, 2.5);
        }
      }
      t.el.style.transform = `translate(${Math.round(t.x)}px, 0)`;

      // ¿Llegó al servidor PROD?
      if (Math.abs(t.x - cx) < 22) {
        t.el.remove();
        threats.splice(i, 1);
        lives--;
        server.classList.add('hit');
        setTimeout(() => server.classList.remove('hit'), 320);
        beep(150, 0.16, 'sawtooth', 0.05);
        renderHud();
        if (lives <= 0) {
          endGame();
          return;
        }
      }
    }

    // Mueve agentes Clawd.
    for (let i = runners.length - 1; i >= 0; i--) {
      const r = runners[i];
      const walkFrame = Math.floor(now / 95) % 2 ? clawd.walkA : clawd.walkB;
      if (r.state === 'out') {
        r.x += r.side * runnerSpeed * dt;
        r.svgWrap.innerHTML = toSvg(walkFrame, 2.5, r.side < 0);

        // Colisión con cualquier amenaza en su lado.
        const hitIdx = threats.findIndex((t) => Math.abs(t.x - r.x) < 26);
        if (hitIdx !== -1) {
          const hit = threats[hitIdx];
          hit.hp--;
          if (hit.hp <= 0) {
            hit.el.remove();
            threats.splice(hitIdx, 1);
            score += hit.points;
            fixedTotal++;
            wave = 1 + Math.floor(fixedTotal / 7);
            flashSpark(hit.x, `+${hit.points}`);
            beep(780, 0.06);
            // Cada 8 arreglos: Q4 BOOST + agente extra hasta 5.
            if (fixedTotal % 8 === 0) {
              boostUntil = now + 5000;
              if (maxAgents < 5) maxAgents++;
              flashSpark(cx - 12, c.calloutPower, true);
              playChime();
            }
          } else {
            hit.targetedBy = null;
            hit.x += hit.side < 0 ? -24 : 24;
            flashSpark(hit.x, '-1');
            beep(460, 0.06);
          }
          r.state = 'back';
          r.tag.textContent = c.calloutDone;
          renderHud();
        } else if (r.x < -30 || r.x > arenaWidth() + 30) {
          r.state = 'back';
        }
      } else {
        const dir = cx > r.x ? 1 : -1;
        r.x += dir * (runnerSpeed * 1.15) * dt;
        r.svgWrap.innerHTML = toSvg(walkFrame, 2.5, dir < 0);
        if (Math.abs(r.x - cx) < 18) {
          r.el.remove();
          runners.splice(i, 1);
          renderHud();
          continue;
        }
      }
      r.el.style.transform = `translate(${Math.round(r.x)}px, 0)`;
    }

    positionRuben(now < pointUntil);
    raf = requestAnimationFrame(loop);
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault();
      stopArcade();
      return;
    }
    if (e.key.toLowerCase() === 'm') {
      setMuted(!isMuted());
      syncMute();
      return;
    }
    if (!running) {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        beginShift();
      }
      return;
    }
    if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
      e.preventDefault();
      aim = -1;
      dispatch(-1);
    } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
      e.preventDefault();
      aim = 1;
      dispatch(1);
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      dispatch(aim);
    }
  }

  arena.addEventListener('pointerdown', (e) => {
    if (!running) return;
    const rect = arena.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const side: Side = clickX < rect.width / 2 ? -1 : 1;
    dispatch(side);
  });

  startBtn.addEventListener('click', beginShift);
  muteBtn.addEventListener('click', () => {
    setMuted(!isMuted());
    syncMute();
  });
  closeBtn.addEventListener('click', stopArcade);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) stopArcade();
  });
  window.addEventListener('keydown', onKey);

  positionRuben(false);
  renderHud();
  startBtn.focus();

  teardown = () => {
    running = false;
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKey);
    clearEntities();
  };
}

export function stopArcade() {
  if (!active) return;
  teardown?.();
  teardown = null;
  backdrop?.remove();
  backdrop = null;
  active = false;
}
