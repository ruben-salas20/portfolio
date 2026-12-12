/**
 * Terminal interactiva del homelab (`ruben@rtx3050:~`).
 * Permite ejecutar comandos temáticos (nvidia-smi, whoami, tokenize, quantize,
 * agents, play, sudo hire ruben, secrets...) y sirve también como centro de
 * descubrimiento en móvil o escritorio.
 */
import { eggCopy, SECRET_IDS } from './i18n';
import { beep, burstTokens, getDiscovered, playChime, unlockSecret } from './secrets';
import type { QuantLevel } from './quantize';
import { parseQuantLevel } from './quantize';

export interface TerminalActions {
  tokenize: () => void;
  quantize: (level: QuantLevel) => void;
  agents: () => void;
  arcade: () => void;
  reset: () => void;
}

const COMMANDS = [
  'help',
  'whoami',
  'curl',
  'nvidia-smi',
  'tokenize',
  'quantize',
  'quantize fp16',
  'quantize q8',
  'quantize q4',
  'quantize q2',
  'quantize 1bit',
  'agents',
  'play',
  'secrets',
  'cat AGENTS.md',
  'sudo hire ruben',
  'reset',
  'clear',
  'exit',
];

const NVIDIA_SMI = [
  '+---------------------------------------------------------------------------+',
  '| NVIDIA-SMI 570.124    Driver Version: 570.124      CUDA Version: 12.8     |',
  '|-------------------------------+----------------------+--------------------+',
  '| GPU  Name                     | Bus-Id        Disp.A | Volatile Uncorr.   |',
  '| Fan  Temp   Perf  Pwr:Usage   |         Memory-Usage | GPU-Util  Compute  |',
  '|===============================+======================+====================|',
  '|   0  NVIDIA GeForce RTX 3050  | 00000000:01:00.0 Off |                  0 |',
  '| 48%   67C    P0    49W /  75W |   4820MiB /  6144MiB |     82%    Default |',
  '+-------------------------------+----------------------+--------------------+',
  '| Processes:                                                                |',
  '|  PID  Type  Process name                                       GPU Memory |',
  '|  404  C     llama-server (Sibundoy-Translate-1.7B-Q4_K_M)         1940MiB |',
  '|  777  C     agent-evals-harness                                   2880MiB |',
  '+---------------------------------------------------------------------------+',
];

let open = false;
let backdrop: HTMLElement | null = null;
let history: string[] = [];
let historyIdx = -1;

export function isTerminalOpen() {
  return open;
}

export function openTerminal(actions: TerminalActions) {
  if (open) return;
  open = true;
  unlockSecret('terminal');
  beep(500, 0.05);

  const c = eggCopy();
  const t = c.terminal;

  backdrop = document.createElement('div');
  backdrop.className = 'ee-term-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', t.title);

  const box = document.createElement('div');
  box.className = 'ee-term';

  const head = document.createElement('div');
  head.className = 'ee-term-head';

  const title = document.createElement('span');
  title.className = 'ee-term-title';
  const dot = document.createElement('span');
  dot.className = 'ee-term-dot';
  title.append(dot, t.title);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'ee-btn';
  closeBtn.textContent = 'Esc';
  closeBtn.setAttribute('aria-label', t.close);
  closeBtn.addEventListener('click', () => closeTerminal());

  head.append(title, closeBtn);

  const log = document.createElement('div');
  log.className = 'ee-term-log';

  const chips = document.createElement('div');
  chips.className = 'ee-term-chips';

  const form = document.createElement('form');
  form.className = 'ee-term-form';

  const prompt = document.createElement('span');
  prompt.className = 'ee-term-prompt';
  prompt.textContent = '$';

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'ee-term-input';
  input.placeholder = t.placeholder;
  input.autocomplete = 'off';
  input.spellcheck = false;

  form.append(prompt, input);
  box.append(head, log, chips, form);
  backdrop.append(box);
  document.body.append(backdrop);

  function print(lines: string | readonly string[], cls = '') {
    const arr = typeof lines === 'string' ? [lines] : lines;
    for (const text of arr) {
      const p = document.createElement('p');
      p.className = cls ? `ee-term-line ${cls}` : 'ee-term-line';
      p.textContent = text;
      log.append(p);
    }
    log.scrollTop = log.scrollHeight;
  }

  print(t.welcome, 'muted');

  function runCommand(raw: string) {
    const line = raw.trim();
    if (!line) return;
    history.unshift(line);
    historyIdx = -1;
    print(`$ ${line}`, 'cmd');

    const lower = line.toLowerCase();
    const parts = lower.split(/\s+/);
    const cmd = parts[0];

    if (cmd === 'help' || cmd === '?') {
      print(t.helpHeader);
      const pad = Math.max(...t.helpLines.map(([k]) => k.length)) + 2;
      for (const [k, desc] of t.helpLines) {
        print(`  ${k.padEnd(pad)}${desc}`, 'muted');
      }
      return;
    }

    if (cmd === 'clear' || cmd === 'cls') {
      log.replaceChildren();
      return;
    }

    if (cmd === 'exit' || cmd === 'quit' || cmd === 'q') {
      closeTerminal();
      return;
    }

    if (cmd === 'whoami' || cmd === 'curl') {
      print(t.whoami);
      return;
    }

    if (cmd === 'nvidia-smi' || cmd === 'gpu') {
      print(NVIDIA_SMI, 'muted');
      return;
    }

    if (lower === 'cat agents.md' || lower === 'agents.md') {
      print(t.agentsMd);
      return;
    }

    if (lower.startsWith('rm -rf')) {
      print(t.rmRf, 'accent');
      beep(200, 0.12);
      return;
    }

    if (lower === 'sudo hire ruben' || lower === 'hire') {
      print(t.hireLines, 'accent');
      burstTokens();
      playChime();
      if (navigator.clipboard) {
        navigator.clipboard
          .writeText('rubensalas0907@gmail.com')
          .then(() => print(t.hireCopied, 'cmd'))
          .catch(() => {});
      }
      return;
    }

    if (cmd === 'secrets' || cmd === 'badges') {
      const found = getDiscovered();
      print(t.secretsHeader(found.size, SECRET_IDS.length));
      for (const id of SECRET_IDS) {
        const ok = found.has(id);
        print(`  [${ok ? 'x' : ' '}] ${ok ? c.secretNames[id] : t.secretLockedHint}`, ok ? 'cmd' : 'muted');
      }
      return;
    }

    if (cmd === 'tokenize' || cmd === 'tokens') {
      print(t.launched.tokens, 'muted');
      closeTerminal();
      actions.tokenize();
      return;
    }

    if (cmd === 'quantize' || cmd === 'quant' || cmd === 'q2' || cmd === 'q4' || cmd === '1bit') {
      const arg = cmd === 'quantize' || cmd === 'quant' ? parts[1] : cmd;
      const lvl = parseQuantLevel(arg);
      if (!lvl) {
        print(t.unknown(line), 'accent');
        return;
      }
      print(t.launched.quantize(c.quantize.levels[lvl].name), 'muted');
      closeTerminal();
      actions.quantize(lvl);
      return;
    }

    if (cmd === 'agents' || cmd === 'clawd' || cmd === 'swarm') {
      print(t.launched.agents, 'muted');
      closeTerminal();
      actions.agents();
      return;
    }

    if (cmd === 'play' || cmd === 'arcade' || cmd === 'game') {
      print(t.launched.arcade, 'muted');
      closeTerminal();
      actions.arcade();
      return;
    }

    if (cmd === 'reset') {
      actions.reset();
      print(t.resetDone, 'muted');
      return;
    }

    print(t.unknown(line), 'accent');
    beep(240, 0.06);
  }

  for (const cmd of t.quickChips) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'ee-btn';
    chip.textContent = cmd;
    chip.addEventListener('click', () => {
      runCommand(cmd);
      input.focus();
    });
    chips.append(chip);
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = input.value;
    input.value = '';
    runCommand(val);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeTerminal();
    } else if (e.key === 'ArrowUp') {
      if (history.length === 0) return;
      e.preventDefault();
      historyIdx = Math.min(history.length - 1, historyIdx + 1);
      input.value = history[historyIdx];
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx <= 0) {
        historyIdx = -1;
        input.value = '';
      } else {
        historyIdx--;
        input.value = history[historyIdx];
      }
    } else if (e.key === 'Tab') {
      const val = input.value.trim().toLowerCase();
      if (!val) return;
      const match = COMMANDS.find((cName) => cName.toLowerCase().startsWith(val));
      if (match) {
        e.preventDefault();
        input.value = match;
      }
    }
  });

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeTerminal();
  });

  // Evita que la propia tecla `/` que abre la terminal se cuele en el input.
  const openedAt = performance.now();
  input.addEventListener('input', () => {
    if (input.value === '/' && performance.now() - openedAt < 250) {
      input.value = '';
    }
  });
  requestAnimationFrame(() => {
    input.value = '';
    input.focus();
  });
}

export function closeTerminal() {
  if (!open) return;
  backdrop?.remove();
  backdrop = null;
  open = false;
}
