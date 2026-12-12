/**
 * Coordinador del playground de easter eggs. Se importa de forma dinámica
 * solo cuando el usuario dispara algún atajo o botón, de modo que ni este
 * código ni `easter-eggs.css` se descargan en una visita normal.
 */
import '../../styles/easter-eggs.css';
import { eggCopy } from './i18n';
import { beep, showToast, unlockSecret } from './secrets';
import { isTokenVisionActive, startTokenVision, stopTokenVision } from './tokens';
import { isQuantizeActive, parseQuantLevel, startQuantize, stopQuantize, type QuantLevel } from './quantize';
import { isAgentsActive, setArcadeLauncher, startAgents, stopAgents } from './agents';
import { isArcadeActive, startArcade, stopArcade } from './arcade';
import { closeTerminal, isTerminalOpen, openTerminal } from './terminal';

let escBound = false;

function resetAll() {
  stopArcade();
  closeTerminal();
  stopTokenVision();
  stopQuantize();
  stopAgents();
}

function launchTokens() {
  if (isQuantizeActive()) stopQuantize();
  if (isTokenVisionActive()) stopTokenVision();
  else startTokenVision('tokens');
}

function launchQuantize(level: QuantLevel = 'q4') {
  if (isTokenVisionActive()) stopTokenVision();
  startQuantize(level);
}

function launchAgents() {
  if (isAgentsActive()) stopAgents();
  else startAgents();
}

function launchArcade() {
  closeTerminal();
  stopAgents();
  startArcade();
}

function launchTerminal() {
  if (isTerminalOpen()) {
    closeTerminal();
    return;
  }
  openTerminal({
    tokenize: launchTokens,
    quantize: launchQuantize,
    agents: launchAgents,
    arcade: launchArcade,
    reset: resetAll,
  });
}

function triggerThermal() {
  const c = eggCopy();
  const isNew = unlockSecret('thermal');
  if (!isNew) {
    showToast('RTX 3050 (6 GB)', c.thermalToast, 3400);
    beep(260, 0.1, 'sawtooth', 0.04);
  }
}

function ensureEscHandler() {
  if (escBound) return;
  escBound = true;
  setArcadeLauncher(launchArcade);

  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (isArcadeActive()) {
      stopArcade();
    } else if (isTerminalOpen()) {
      closeTerminal();
    } else if (isTokenVisionActive()) {
      stopTokenVision();
    } else if (isQuantizeActive()) {
      stopQuantize();
    } else if (isAgentsActive()) {
      stopAgents();
    }
  });
}

export function runAction(action: string, arg?: string) {
  ensureEscHandler();
  switch (action) {
    case 'terminal':
      launchTerminal();
      break;
    case 'tokens':
      launchTokens();
      break;
    case 'quantize':
      launchQuantize(parseQuantLevel(arg) ?? 'q4');
      break;
    case 'agents':
      launchAgents();
      break;
    case 'arcade':
      launchArcade();
      break;
    case 'thermal':
      triggerThermal();
      break;
    case 'reset':
      resetAll();
      break;
  }
}
