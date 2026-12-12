/**
 * Modo «Visión de tokens»: transforma los textos visibles de la página en
 * fichas de color estilo BPE (o en sus IDs numéricos), inspirado en el
 * artículo «Qué es un token». Es 100 % reversible al salir.
 */
import { eggCopy } from './i18n';
import { beep, unlockSecret } from './secrets';

type Mode = 'tokens' | 'ids';

interface SavedNode {
  parent: Node;
  wrapper: HTMLSpanElement;
  original: Text;
}

let active = false;
let mode: Mode = 'tokens';
let saved: SavedNode[] = [];
let hud: HTMLElement | null = null;
let tokenCount = 0;

/** Hash determinista en el rango típico de un vocabulario moderno (200k). */
function tokenId(piece: string): number {
  let h = 2166136261;
  for (let i = 0; i < piece.length; i++) {
    h ^= piece.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 100 + ((h >>> 0) % 199800);
}

/**
 * Divide un texto en piezas tipo BPE: conserva espacios pegados a la palabra
 * siguiente (como GPT) y parte palabras largas en sub-piezas de 3–5 letras.
 */
function splitPieces(text: string): string[] {
  const raw = text.match(/\s*[\p{L}\p{N}]+|\s*[^\s\p{L}\p{N}]+|\s+/gu);
  if (!raw) return [];
  const out: string[] = [];
  for (const chunk of raw) {
    const leadSpace = chunk.match(/^\s+/)?.[0] ?? '';
    const core = chunk.slice(leadSpace.length);
    if (core.length <= 7 || !/^[\p{L}]+$/u.test(core)) {
      out.push(chunk);
      continue;
    }
    // Palabras largas: primer trozo con espacio + sub-piezas.
    let idx = 0;
    let first = true;
    while (idx < core.length) {
      const rem = core.length - idx;
      const step = rem <= 5 ? rem : first ? 4 : 3;
      const part = (first ? leadSpace : '') + core.slice(idx, idx + step);
      out.push(part);
      idx += step;
      first = false;
    }
  }
  return out;
}

function collectTextNodes(): Text[] {
  const root = document.querySelector('main');
  const header = document.querySelector('.site-header');
  const targets = [header, root].filter((el): el is Element => Boolean(el));
  const nodes: Text[] = [];

  for (const target of targets) {
    const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT, {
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
    let current = walker.nextNode();
    while (current) {
      nodes.push(current as Text);
      current = walker.nextNode();
    }
  }
  return nodes;
}

function renderTokens() {
  const c = eggCopy();
  let colorIndex = 0;
  tokenCount = 0;

  for (const item of saved) {
    const pieces = splitPieces(item.original.nodeValue ?? '');
    const frag = document.createDocumentFragment();

    for (const piece of pieces) {
      const id = tokenId(piece);
      const span = document.createElement('span');
      span.className = `ee-tok ee-c${colorIndex % 5}${mode === 'ids' ? ' ee-tok-id' : ''}`;
      span.title = c.tokens.tooltip(id);

      if (mode === 'ids') {
        span.textContent = String(id);
        frag.append(span, ' ');
      } else {
        for (const sub of piece.split(/( )/)) {
          if (!sub) continue;
          if (sub === ' ') {
            const sp = document.createElement('span');
            sp.className = 'ee-tok-space';
            sp.textContent = '␣';
            span.append(sp);
          } else {
            span.append(sub);
          }
        }
        frag.append(document.createElement('wbr'), span);
      }
      colorIndex++;
      tokenCount++;
    }
    item.wrapper.replaceChildren(frag);
  }
  updateHud();
}

function updateHud() {
  if (!hud) return;
  const c = eggCopy();
  const stat = hud.querySelector<HTMLElement>('[data-stat]');
  if (stat) stat.textContent = c.tokens.stat(tokenCount);
  hud.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.mode === mode));
  });
}

function buildHud() {
  const c = eggCopy();
  hud = document.createElement('div');
  hud.className = 'ee-hud';
  hud.setAttribute('role', 'region');
  hud.setAttribute('aria-label', c.tokens.label);

  const label = document.createElement('span');
  label.className = 'ee-hud-label';
  label.textContent = c.tokens.label;

  const stat = document.createElement('span');
  stat.className = 'ee-hud-stat';
  stat.dataset.stat = '';

  const group = document.createElement('div');
  group.className = 'ee-hud-group';

  const modes: [Mode, string][] = [
    ['tokens', c.tokens.modeTokens],
    ['ids', c.tokens.modeIds],
  ];
  for (const [m, text] of modes) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ee-btn';
    btn.dataset.mode = m;
    btn.textContent = text;
    btn.addEventListener('click', () => {
      if (mode === m) return;
      mode = m;
      beep(m === 'ids' ? 660 : 520, 0.05);
      renderTokens();
    });
    group.append(btn);
  }

  const exit = document.createElement('button');
  exit.type = 'button';
  exit.className = 'ee-btn';
  exit.textContent = `${c.tokens.exit} (Esc)`;
  exit.addEventListener('click', () => stopTokenVision());

  hud.append(label, stat, group, exit);
  document.body.append(hud);
}

export function isTokenVisionActive() {
  return active;
}

export function startTokenVision(initialMode: Mode = 'tokens') {
  if (active) {
    mode = initialMode;
    renderTokens();
    return;
  }
  active = true;
  mode = initialMode;
  saved = [];

  for (const textNode of collectTextNodes()) {
    const parent = textNode.parentNode;
    if (!parent) continue;
    const wrapper = document.createElement('span');
    wrapper.className = 'ee-tok-wrap';
    parent.replaceChild(wrapper, textNode);
    saved.push({ parent, wrapper, original: textNode });
  }

  buildHud();
  renderTokens();
  unlockSecret('tokens');
  beep(587.33, 0.07);
}

export function stopTokenVision() {
  if (!active) return;
  for (const item of saved) {
    if (item.wrapper.parentNode) {
      item.wrapper.parentNode.replaceChild(item.original, item.wrapper);
    }
  }
  saved = [];
  hud?.remove();
  hud = null;
  active = false;
}

export function toggleTokenVision() {
  if (active) stopTokenVision();
  else startTokenVision();
}
