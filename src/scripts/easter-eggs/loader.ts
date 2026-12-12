/**
 * Cargador mínimo siempre activo (~2 KB). Escucha los atajos ocultos y el
 * saludo de consola, e importa `playground.ts` bajo demanda al primer uso.
 *
 * Disparadores:
 * - `/` o `Ctrl+K` / `Cmd+K` o botón discreto del pie → Terminal interactiva
 * - Escribir `tokenize`, `quantize`, `agents` o `play` → Modo correspondiente
 * - Código Konami (↑↑↓↓←→←→BA) o 5 clics rápidos en «Rubén Salas» → Agentes
 * - 6 clics rápidos en el botón de tema → Thermal throttle (RTX 3050)
 * - `window.ruben` en la consola de DevTools
 */

const KONAMI = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
];

const SECRET_WORDS: Record<string, [string, string?]> = {
  tokenize: ['tokens'],
  quantize: ['quantize', 'q2'],
  agents: ['agents'],
  clawd: ['agents'],
  play: ['arcade'],
  arcade: ['arcade'],
};

const STORAGE_KEY = 'rs_secrets_v1';

let playgroundPromise: Promise<typeof import('./playground')> | null = null;

function dispatch(action: string, arg?: string) {
  playgroundPromise ??= import('./playground');
  void playgroundPromise.then((mod) => mod.runAction(action, arg));
}

function isEditable(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));
}

// Actualiza el contador discreto del pie si el usuario ya encontró algún secreto.
function syncInitialBadge() {
  const badge = document.querySelector<HTMLElement>('[data-ee-count]');
  if (!badge) return;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed) && parsed.length > 0) {
      badge.textContent = `${parsed.length}/6`;
      badge.hidden = false;
    }
  } catch {
    // Sin almacenamiento.
  }
}

syncInitialBadge();

// Botón discreto del pie (`curl rubensalas.dev` / `>_`).
document.querySelectorAll<HTMLElement>('[data-ee-open]').forEach((el) => {
  el.addEventListener('click', () => dispatch('terminal'));
});

// 5 clics rápidos en el nombre → despierta el enjambre de agentes.
const siteName = document.querySelector<HTMLElement>('.site-name');
if (siteName) {
  let clicks = 0;
  let lastClick = 0;
  siteName.addEventListener('click', () => {
    const now = performance.now();
    clicks = now - lastClick < 700 ? clicks + 1 : 1;
    lastClick = now;
    if (clicks >= 5) {
      clicks = 0;
      dispatch('agents');
    }
  });
}

// 6 clics rápidos en el botón de tema → thermal throttle de la RTX 3050.
const themeBtn = document.querySelector<HTMLElement>('.theme-toggle');
if (themeBtn) {
  const taps: number[] = [];
  themeBtn.addEventListener('click', () => {
    const now = performance.now();
    taps.push(now);
    while (taps.length && now - taps[0] > 3000) taps.shift();
    if (taps.length >= 6) {
      taps.length = 0;
      dispatch('thermal');
    }
  });
}

// Teclado: `/` o `Ctrl/Cmd+K`, código Konami y palabras mágicas.
let konamiPos = 0;
let wordBuffer = '';
let lastWordKey = 0;

window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    dispatch('terminal');
    return;
  }

  if (isEditable(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;

  if (e.key === '/') {
    e.preventDefault();
    dispatch('terminal');
    return;
  }

  // Konami code.
  const expected = KONAMI[konamiPos];
  if (e.key === expected || e.key.toLowerCase() === expected) {
    konamiPos++;
    if (konamiPos === KONAMI.length) {
      konamiPos = 0;
      dispatch('agents');
    }
  } else {
    konamiPos = e.key === KONAMI[0] ? 1 : 0;
  }

  // Palabras mágicas escritas al vuelo.
  if (e.key.length === 1 && /[a-z]/i.test(e.key)) {
    const now = performance.now();
    if (now - lastWordKey > 3500) wordBuffer = '';
    lastWordKey = now;
    wordBuffer = (wordBuffer + e.key.toLowerCase()).slice(-12);
    for (const [word, [action, arg]] of Object.entries(SECRET_WORDS)) {
      if (wordBuffer.endsWith(word)) {
        wordBuffer = '';
        dispatch(action, arg);
        break;
      }
    }
  }
});

// Saludo de consola + API `window.ruben` para curiosos con DevTools abierto.
const isEn = document.documentElement.lang === 'en';
console.log(
  '%c rs %c ' + (isEn ? 'rubensalas.dev — curious mode' : 'rubensalas.dev — modo curioso'),
  'background:#111;color:#fff;font-weight:700;padding:2px 6px;border-radius:3px;',
  'color:#15803d;font-weight:600;',
);
console.log(
  isEn
    ? 'Press / (or Ctrl+K) for the homelab terminal, type "tokenize", "quantize", "play", or enter the Konami code (↑↑↓↓←→←→BA).'
    : 'Pulsa / (o Ctrl+K) para abrir la terminal, escribe "tokenize", "quantize", "play", o haz el código Konami (↑↑↓↓←→←→BA).',
);

(window as unknown as Record<string, unknown>).ruben = {
  terminal: () => dispatch('terminal'),
  tokenize: () => dispatch('tokens'),
  quantize: (level = 'q2') => dispatch('quantize', level),
  agents: () => dispatch('agents'),
  play: () => dispatch('arcade'),
  reset: () => dispatch('reset'),
};
