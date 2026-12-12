/**
 * Registro persistente de secretos descubiertos, notificaciones discretas
 * (toasts) y sintetizador 8-bit mínimo con Web Audio (sin archivos externos).
 */
import { eggCopy, SECRET_IDS, type SecretId } from './i18n';

const STORAGE_KEY = 'rs_secrets_v1';

let audioCtx: AudioContext | null = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function setMuted(next: boolean) {
  muted = next;
}

/** Tono corto tipo chiptune; falla en silencio si el navegador bloquea audio. */
export function beep(freq: number, duration = 0.08, type: OscillatorType = 'square', volume = 0.04) {
  if (muted) return;
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    audioCtx ??= new Ctx();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(volume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch {
    // Sin audio disponible: no pasa nada.
  }
}

export function playChime() {
  beep(523.25, 0.07, 'square', 0.035);
  setTimeout(() => beep(659.25, 0.07, 'square', 0.035), 65);
  setTimeout(() => beep(783.99, 0.12, 'square', 0.035), 130);
}

export function getDiscovered(): Set<SecretId> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((x): x is SecretId => SECRET_IDS.includes(x as SecretId)));
  } catch {
    return new Set();
  }
}

function saveDiscovered(set: Set<SecretId>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]));
  } catch {
    // Modo privado o sin almacenamiento.
  }
}

let toastTimer = 0;

export function showToast(title: string, subtitle?: string, ms = 3200) {
  let el = document.querySelector<HTMLElement>('.ee-toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'ee-toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.append(el);
  }
  el.replaceChildren();
  const strong = document.createElement('strong');
  strong.textContent = title;
  el.append(strong);
  if (subtitle) {
    const sub = document.createElement('span');
    sub.textContent = subtitle;
    el.append(sub);
  }
  el.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    el?.classList.remove('visible');
  }, ms);
}

export function updateFooterBadge() {
  const badge = document.querySelector<HTMLElement>('[data-ee-count]');
  if (!badge) return;
  const count = getDiscovered().size;
  if (count > 0) {
    badge.textContent = `${count}/${SECRET_IDS.length}`;
    badge.hidden = false;
  } else {
    badge.hidden = true;
  }
}

/** Marca un secreto como descubierto; la primera vez lanza notificación y sonido. */
export function unlockSecret(id: SecretId): boolean {
  const discovered = getDiscovered();
  if (discovered.has(id)) return false;
  discovered.add(id);
  saveDiscovered(discovered);
  updateFooterBadge();
  const c = eggCopy();
  const done = discovered.size === SECRET_IDS.length;
  showToast(
    done ? c.allSecrets : `${c.secretUnlocked} (${discovered.size}/${SECRET_IDS.length})`,
    c.secretNames[id],
    done ? 4500 : 3200,
  );
  playChime();
  return true;
}

/** Lluvia breve de tokens de colores para momentos especiales (p. ej. `sudo hire ruben`). */
export function burstTokens() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const words = ['tok', 'LoRA', 'GGUF', '200', 'eval', 'vLLM', 'Q4', 'MCP', 'AI', 'rs'];
  const container = document.createElement('div');
  container.className = 'ee-burst';
  container.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 24; i++) {
    const chip = document.createElement('span');
    chip.className = `ee-burst-chip ee-c${i % 5}`;
    chip.textContent = words[i % words.length];
    const angle = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.3;
    const dist = 90 + Math.random() * 140;
    chip.style.setProperty('--dx', `${Math.round(Math.cos(angle) * dist)}px`);
    chip.style.setProperty('--dy', `${Math.round(Math.sin(angle) * dist - 40)}px`);
    chip.style.setProperty('--rot', `${Math.round((Math.random() - 0.5) * 50)}deg`);
    container.append(chip);
  }
  document.body.append(container);
  setTimeout(() => container.remove(), 1100);
}
