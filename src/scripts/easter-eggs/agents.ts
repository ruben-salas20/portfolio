/**
 * Dock interactivo de agentes: revive los sprites pixel art de Rubén y Clawd
 * (src/scripts/sprites.ts) en una franja inferior donde cualquiera puede
 * soltar fallos (bugs, 404, paredes rotas) haciendo clic y sumar más Clawd.
 */
import {
  bang,
  bug,
  check,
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
import { beep, unlockSecret } from './secrets';

type Kind = 'bug' | 'sign' | 'wall';
type WalkerState = 'idle' | 'wander' | 'going' | 'working' | 'returning';

const PX = 3;
const SPEED = 78;
const FIX_MS = 1400;
const STEP_MS = 140;
const MAX_CLAWDS = 8;

class PixelSprite {
  readonly el = document.createElement('div');
  x = 0;
  lift = 0;
  mirror = false;
  frame: Grid;
  readonly px: number;
  private drawn: { frame: Grid; mirror: boolean } | null = null;

  constructor(parent: HTMLElement, frame: Grid, px = PX) {
    this.frame = frame;
    this.px = px;
    this.el.className = 'sprite';
    parent.append(this.el);
  }

  get width() {
    return this.frame[0].length * this.px;
  }

  get height() {
    return this.frame.length * this.px;
  }

  render() {
    if (this.drawn?.frame !== this.frame || this.drawn.mirror !== this.mirror) {
      this.el.innerHTML = toSvg(this.frame, this.px, this.mirror);
      this.drawn = { frame: this.frame, mirror: this.mirror };
    }
    this.el.style.transform = `translate(${Math.round(this.x)}px, ${-Math.round(this.lift)}px)`;
  }

  fadeOut() {
    this.el.style.opacity = '0';
    setTimeout(() => this.el.remove(), 260);
  }
}

interface Glitch {
  kind: Kind;
  body: PixelSprite;
  mark: PixelSprite;
  spark: PixelSprite | null;
  taken: boolean;
  fixed: boolean;
  dir: number;
}

interface Agent {
  sprite: PixelSprite;
  home: number;
  state: WalkerState;
  target: Glitch | null;
  spot: number;
  until: number;
  nextWander: number;
  blinkOffset: number;
  bubble: HTMLElement;
  bubbleUntil: number;
}

let active = false;
let dock: HTMLElement | null = null;
let cleanup: (() => void) | null = null;
let onPlayArcade: (() => void) | null = null;

export function setArcadeLauncher(fn: () => void) {
  onPlayArcade = fn;
}

export function isAgentsActive() {
  return active;
}

export function startAgents() {
  if (active) return;
  active = true;
  unlockSecret('agents');
  beep(523.25, 0.06);

  const c = eggCopy().agents;
  dock = document.createElement('section');
  dock.className = 'ee-agents-dock';
  dock.setAttribute('aria-label', c.title);

  const stage = document.createElement('div');
  stage.className = 'ee-agents-stage';

  const hint = document.createElement('span');
  hint.className = 'ee-agents-stage-hint';
  hint.textContent = c.hint;
  stage.append(hint);

  const bar = document.createElement('div');
  bar.className = 'ee-agents-bar';

  const left = document.createElement('div');
  left.className = 'ee-hud-group';

  const status = document.createElement('span');
  status.className = 'ee-hud-stat';

  const right = document.createElement('div');
  right.className = 'ee-hud-group';

  const btnBug = document.createElement('button');
  btnBug.type = 'button';
  btnBug.className = 'ee-btn';
  btnBug.textContent = c.dropBug;

  const btn404 = document.createElement('button');
  btn404.type = 'button';
  btn404.className = 'ee-btn';
  btn404.textContent = c.drop404;

  const btnWall = document.createElement('button');
  btnWall.type = 'button';
  btnWall.className = 'ee-btn';
  btnWall.textContent = c.dropWall;

  const btnClawd = document.createElement('button');
  btnClawd.type = 'button';
  btnClawd.className = 'ee-btn ee-btn-accent';
  btnClawd.textContent = c.spawnClawd;

  const btnArcade = document.createElement('button');
  btnArcade.type = 'button';
  btnArcade.className = 'ee-btn';
  btnArcade.textContent = `▶ ${c.playArcade}`;

  const btnClose = document.createElement('button');
  btnClose.type = 'button';
  btnClose.className = 'ee-btn';
  btnClose.textContent = `${c.close} (Esc)`;

  left.append(btnBug, btn404, btnWall, btnClawd);
  right.append(status, btnArcade, btnClose);
  bar.append(left, right);
  dock.append(stage, bar);
  document.body.append(dock);

  const width = () => Math.max(260, stage.clientWidth);
  const rand = (min: number, max: number) => min + Math.random() * (max - min);

  // Rubén a la izquierda dirigiendo.
  const rubenSprite = new PixelSprite(stage, ruben.stand, RUBEN_PX);
  rubenSprite.x = 12;
  rubenSprite.el.classList.add('sprite-ruben');
  rubenSprite.el.dataset.name = c.rubenName;
  const rubenBubble = document.createElement('div');
  rubenBubble.className = 'bubble';
  rubenBubble.hidden = true;
  stage.append(rubenBubble);
  let rubenBubbleUntil = 0;
  let pointUntil = 0;

  function rubenSay(line: string, ms = 1600) {
    rubenBubble.textContent = line;
    rubenBubble.hidden = false;
    rubenBubbleUntil = performance.now() + ms;
  }

  const agents: Agent[] = [];
  let glitches: Glitch[] = [];
  let fixedCount = 0;

  function updateStatus() {
    status.textContent = `${agents.length} Clawd · ${c.fixedCount(fixedCount)}`;
    if (agents.length >= MAX_CLAWDS) {
      btnClawd.disabled = true;
      btnClawd.title = c.maxClawds;
    }
  }

  function addClawd(x?: number) {
    if (agents.length >= MAX_CLAWDS) {
      rubenSay(c.tooMany, 2000);
      beep(200, 0.12);
      return;
    }
    const sp = new PixelSprite(stage, clawd.stand, PX);
    sp.x = x ?? rand(68, Math.max(100, width() - 60));
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.hidden = true;
    stage.append(bubble);
    agents.push({
      sprite: sp,
      home: sp.x,
      state: 'idle',
      target: null,
      spot: sp.x,
      until: 0,
      nextWander: performance.now() + rand(2000, 5000),
      blinkOffset: Math.random() * 3000,
      bubble,
      bubbleUntil: 0,
    });
    updateStatus();
    if (agents.length >= MAX_CLAWDS) {
      rubenSay(c.tooMany, 2200);
    }
  }

  function agentSay(a: Agent, line: string, ms = 1300) {
    a.bubble.textContent = line;
    a.bubble.hidden = false;
    a.bubbleUntil = performance.now() + ms;
  }

  function spawnGlitch(kind: Kind, x?: number) {
    const frame = kind === 'wall' ? wall.broken : kind === 'sign' ? signs.broken : bug.a;
    const body = new PixelSprite(stage, frame, PX);
    const minX = 76;
    const maxX = Math.max(minX + 10, width() - body.width - 12);
    body.x = Math.min(Math.max(x ?? rand(minX, maxX), minX), maxX);
    const mark = new PixelSprite(stage, bang, PX);
    glitches.push({
      kind,
      body,
      mark,
      spark: null,
      taken: false,
      fixed: false,
      dir: Math.random() < 0.5 ? 1 : -1,
    });
    beep(360, 0.05);
  }

  function fixGlitch(g: Glitch) {
    g.fixed = true;
    g.spark?.fadeOut();
    g.spark = null;
    if (g.kind === 'wall') g.body.frame = wall.fixed;
    if (g.kind === 'sign') g.body.frame = signs.fixed;
    if (g.kind === 'bug') g.body.fadeOut();
    g.mark.frame = check;
    g.mark.el.style.visibility = 'visible';
    fixedCount++;
    updateStatus();
    beep(740, 0.06);
    setTimeout(() => {
      g.mark.fadeOut();
      if (g.kind !== 'bug') g.body.fadeOut();
      glitches = glitches.filter((other) => other !== g);
    }, 900);
  }

  function walkTo(a: Agent, x: number, dt: number, now: number) {
    const d = x - a.sprite.x;
    if (Math.abs(d) < 2) {
      a.sprite.x = x;
      a.sprite.frame = clawd.stand;
      return true;
    }
    a.sprite.mirror = d < 0;
    a.sprite.x += Math.sign(d) * Math.min(Math.abs(d), SPEED * dt);
    a.sprite.frame = Math.floor(now / STEP_MS) % 2 ? clawd.walkA : clawd.walkB;
    return false;
  }

  // Arranca con 2 Clawds y un bug inicial para acción inmediata.
  addClawd(72);
  addClawd(135);
  spawnGlitch('bug', Math.min(width() - 60, 260));

  stage.addEventListener('click', (e) => {
    const rect = stage.getBoundingClientRect();
    const clickX = e.clientX - rect.left - 14;
    const kinds: Kind[] = ['bug', 'sign', 'wall'];
    spawnGlitch(kinds[Math.floor(Math.random() * kinds.length)], clickX);
  });

  btnBug.addEventListener('click', () => spawnGlitch('bug'));
  btn404.addEventListener('click', () => spawnGlitch('sign'));
  btnWall.addEventListener('click', () => spawnGlitch('wall'));
  btnClawd.addEventListener('click', () => {
    addClawd();
    beep(620, 0.06);
  });
  btnArcade.addEventListener('click', () => {
    stopAgents();
    onPlayArcade?.();
  });
  btnClose.addEventListener('click', () => stopAgents());

  let raf = 0;
  let last = performance.now();
  let nextAuto = last + 6500;

  function positionBubble(bubble: HTMLElement, sp: PixelSprite) {
    if (bubble.hidden) return;
    const half = bubble.offsetWidth / 2;
    const center = sp.x + sp.width / 2;
    const x = Math.round(Math.min(Math.max(center, half + 4), width() - half - 4));
    const y = -Math.round(sp.height + sp.lift + 8);
    bubble.style.transform = `translate(${x}px, ${y}px) translateX(-50%)`;
  }

  function tick(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (now >= nextAuto && glitches.length < 2) {
      const kinds: Kind[] = ['bug', 'sign', 'wall'];
      spawnGlitch(kinds[Math.floor(Math.random() * kinds.length)]);
      nextAuto = now + rand(5500, 9500);
    }

    // Despacha agentes libres a los fallos pendientes.
    for (const g of glitches) {
      if (g.taken || g.fixed) continue;
      const free = agents
        .filter((a) => a.state === 'idle' || a.state === 'wander')
        .sort((a, b) => Math.abs(a.sprite.x - g.body.x) - Math.abs(b.sprite.x - g.body.x))[0];
      if (!free) continue;
      g.taken = true;
      free.target = g;
      free.state = 'going';
      const fromLeft = free.sprite.x < g.body.x;
      free.spot = fromLeft ? g.body.x - free.sprite.width - 2 : g.body.x + g.body.width + 2;
      agentSay(free, c.going);
      pointUntil = now + 1200;
      rubenSay(c.assign[g.kind], 1400);
    }

    // Actualiza fallos.
    for (const g of glitches) {
      if (!g.fixed && g.kind === 'bug' && !g.taken) {
        g.body.x += g.dir * 18 * dt;
        if (g.body.x < 76 || g.body.x > width() - g.body.width - 10) g.dir *= -1;
        g.body.frame = Math.floor(now / 180) % 2 ? bug.a : bug.b;
      }
      if (!g.fixed) g.mark.el.style.visibility = Math.floor(now / 400) % 2 ? 'visible' : 'hidden';
      g.mark.x = g.body.x + g.body.width / 2 - g.mark.width / 2;
      g.mark.lift = g.body.height + 5;
      g.body.render();
      g.mark.render();
      g.spark?.render();
    }

    // Actualiza agentes.
    for (const a of agents) {
      a.sprite.lift = 0;
      const g = a.target;
      switch (a.state) {
        case 'idle': {
          a.sprite.frame = (now + a.blinkOffset) % 3000 < 130 ? clawd.blink : clawd.stand;
          if (now >= a.nextWander && glitches.length === 0) {
            a.spot = rand(72, Math.max(90, width() - a.sprite.width - 12));
            a.state = 'wander';
          }
          break;
        }
        case 'wander': {
          if (walkTo(a, a.spot, dt, now)) {
            a.home = a.spot;
            a.state = 'idle';
            a.nextWander = now + rand(3000, 6500);
          }
          break;
        }
        case 'going': {
          if (!g || g.fixed) {
            a.state = 'returning';
            break;
          }
          if (walkTo(a, a.spot, dt, now)) {
            a.sprite.mirror = a.sprite.x > g.body.x;
            a.state = 'working';
            a.until = now + FIX_MS;
            g.spark = new PixelSprite(stage, spark.a, PX);
            g.spark.x = g.body.x + g.body.width / 2 - 4;
            g.spark.lift = g.body.height / 2;
          }
          break;
        }
        case 'working': {
          if (!g) {
            a.state = 'returning';
            break;
          }
          const beat = Math.floor(now / 170) % 2 === 0;
          a.sprite.lift = beat ? 3 : 0;
          if (g.spark) g.spark.frame = beat ? spark.a : spark.b;
          if (now >= a.until) {
            fixGlitch(g);
            agentSay(a, c.done);
            a.state = 'returning';
          }
          break;
        }
        case 'returning': {
          const targetHome = Math.min(a.home, width() - a.sprite.width - 12);
          if (walkTo(a, targetHome, dt, now)) {
            a.state = 'idle';
            a.target = null;
            a.sprite.mirror = false;
            a.nextWander = now + rand(3000, 6500);
          }
          break;
        }
      }
      a.sprite.render();
      if (now > a.bubbleUntil) a.bubble.hidden = true;
      positionBubble(a.bubble, a.sprite);
    }

    // Rubén.
    rubenSprite.frame = now < pointUntil ? ruben.point : ruben.stand;
    rubenSprite.render();
    if (now > rubenBubbleUntil) rubenBubble.hidden = true;
    positionBubble(rubenBubble, rubenSprite);

    raf = requestAnimationFrame(tick);
  }

  raf = requestAnimationFrame(tick);
  cleanup = () => {
    cancelAnimationFrame(raf);
  };
}

export function stopAgents() {
  if (!active) return;
  cleanup?.();
  cleanup = null;
  dock?.remove();
  dock = null;
  active = false;
}
