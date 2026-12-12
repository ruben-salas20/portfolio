/**
 * Modo «Cuantización en vivo»: desliza la página desde FP16 hasta Q2_K y 1-bit,
 * mostrando VRAM (sobre una RTX 3050 de 6 GB) y velocidad estimada.
 * Al volver a FP16 o cerrar, restaura cada texto exactamente como estaba.
 */
import { eggCopy } from './i18n';
import { beep, unlockSecret } from './secrets';

export type QuantLevel = 'fp16' | 'q8' | 'q4' | 'q2' | '1bit';
const LEVELS: readonly QuantLevel[] = ['fp16', 'q8', 'q4', 'q2', '1bit'];
const VRAM_PCT: Record<QuantLevel, number> = {
  fp16: 96,
  q8: 53,
  q4: 28,
  q2: 15,
  '1bit': 4,
};

interface SavedText {
  node: Text;
  original: string;
  isLongParagraph: boolean;
}

let active = false;
let current: QuantLevel = 'fp16';
let saved: SavedText[] = [];
let hud: HTMLElement | null = null;

/** Degrada un texto de forma determinista y divertida al estilo Q2_K. */
function quantizeQ2(text: string): string {
  let idx = 0;
  return text.replace(/\b[\p{L}]{5,}\b/gu, (word) => {
    idx++;
    // Conserva nombres propios clave más o menos reconocibles, pero con guiño.
    if (idx % 4 === 1) {
      // Quita una vocal interna.
      return word.slice(0, 2) + word.slice(2, -1).replace(/[aeiouáéíóú]/i, '') + word.slice(-1);
    }
    if (idx % 7 === 0) {
      // Sustitución leve tipo cuantización extrema.
      return word.replace(/o/i, '0');
    }
    if (idx % 11 === 0) {
      // Pequeña repetición típica de modelos en 2 bits.
      return `${word} ${word.toLowerCase()}`;
    }
    return word;
  });
}

function collectNodes(): SavedText[] {
  const main = document.querySelector('main');
  if (!main) return [];
  const out: SavedText[] = [];
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      if (parent.closest('script, style, svg, pre, code, .ee-hud, .ee-toast, .ee-agents-dock, [data-ee-ignore]')) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  let node = walker.nextNode();
  while (node) {
    const text = node as Text;
    const original = text.nodeValue ?? '';
    const isLongParagraph =
      original.trim().length > 65 && Boolean(text.parentElement?.matches('p'));
    out.push({ node: text, original, isLongParagraph });
    node = walker.nextNode();
  }
  return out;
}

function applyLevel(level: QuantLevel) {
  current = level;
  if (level === 'fp16' || level === 'q8') {
    delete document.documentElement.dataset.eeQuant;
  } else {
    document.documentElement.dataset.eeQuant = level;
  }

  const c = eggCopy();
  let oneBitIdx = 0;

  for (const item of saved) {
    if (level === 'fp16' || level === 'q8' || level === 'q4') {
      item.node.nodeValue = item.original;
    } else if (level === 'q2') {
      item.node.nodeValue = quantizeQ2(item.original);
    } else {
      // 1-bit: comprime párrafos largos en titulares binarios; textos cortos en MAYÚSCULAS.
      if (item.isLongParagraph) {
        const line = c.quantize.oneBitReplacements[oneBitIdx % c.quantize.oneBitReplacements.length];
        item.node.nodeValue = line;
        oneBitIdx++;
      } else {
        item.node.nodeValue = item.original.toUpperCase();
      }
    }
  }

  updateHud();
}

function updateHud() {
  if (!hud) return;
  const info = eggCopy().quantize.levels[current];
  const stat = hud.querySelector<HTMLElement>('[data-stat]');
  if (stat) stat.textContent = `${info.vram} · ${info.speed} · ${info.note}`;
  const fill = hud.querySelector<HTMLElement>('[data-vram]');
  if (fill) {
    fill.style.width = `${VRAM_PCT[current]}%`;
    fill.classList.toggle('hot', current === 'fp16');
  }
  hud.querySelectorAll<HTMLButtonElement>('[data-level]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.level === current));
  });
}

function buildHud() {
  const c = eggCopy();
  hud = document.createElement('div');
  hud.className = 'ee-hud';
  hud.setAttribute('role', 'region');
  hud.setAttribute('aria-label', c.quantize.label);

  const label = document.createElement('span');
  label.className = 'ee-hud-label';
  label.textContent = c.quantize.label;

  const group = document.createElement('div');
  group.className = 'ee-hud-group';
  for (const lvl of LEVELS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ee-btn';
    btn.dataset.level = lvl;
    btn.textContent = c.quantize.levels[lvl].name;
    btn.addEventListener('click', () => {
      const pitch = { fp16: 440, q8: 520, q4: 600, q2: 320, '1bit': 220 }[lvl];
      beep(pitch, 0.06);
      applyLevel(lvl);
    });
    group.append(btn);
  }

  const bar = document.createElement('span');
  bar.className = 'ee-vram-bar';
  bar.setAttribute('aria-hidden', 'true');
  const fill = document.createElement('span');
  fill.className = 'ee-vram-fill';
  fill.dataset.vram = '';
  bar.append(fill);

  const stat = document.createElement('span');
  stat.className = 'ee-hud-stat';
  stat.dataset.stat = '';

  const exit = document.createElement('button');
  exit.type = 'button';
  exit.className = 'ee-btn';
  exit.textContent = `${c.quantize.exit} (Esc)`;
  exit.addEventListener('click', () => stopQuantize());

  hud.append(label, group, bar, stat, exit);
  document.body.append(hud);
}

export function isQuantizeActive() {
  return active;
}

export function startQuantize(level: QuantLevel = 'q4') {
  if (!active) {
    active = true;
    saved = collectNodes();
    buildHud();
    unlockSecret('quantize');
  }
  applyLevel(level);
  beep(480, 0.06);
}

export function stopQuantize() {
  if (!active) return;
  for (const item of saved) {
    item.node.nodeValue = item.original;
  }
  delete document.documentElement.dataset.eeQuant;
  saved = [];
  hud?.remove();
  hud = null;
  active = false;
  current = 'fp16';
}

export function parseQuantLevel(raw?: string): QuantLevel | null {
  if (!raw) return 'q4';
  const clean = raw.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (clean === 'fp16' || clean === '16') return 'fp16';
  if (clean === 'q8' || clean === 'q80' || clean === '8') return 'q8';
  if (clean === 'q4' || clean === 'q4km' || clean === '4') return 'q4';
  if (clean === 'q2' || clean === 'q2k' || clean === '2') return 'q2';
  if (clean === '1bit' || clean === 'bitnet' || clean === '1') return '1bit';
  return null;
}
